from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, BackgroundTasks
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import asyncio
import hmac
import hashlib
import json
import jwt
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = "nuvpro-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

from services.sms_activate_client import SMSActivateClient
from services.syncpay_client import SyncPayClient
from services.qrcode_generator import PIXQRCodeGenerator
from services.polling_service import start_sms_polling

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="NUV PRO API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    telegram_id: Optional[str] = None
    name: str
    email: EmailStr
    password: Optional[str] = None
    balance: float = 0.0
    role: str = "user"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserRegisterFull(BaseModel):
    name: str
    email: EmailStr
    password: str

class NumberPurchaseRequest(BaseModel):
    service: str
    country: int
    platform: str

class NumberRentalRequest(BaseModel):
    service: str
    country: int
    duration_months: int

class Activation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    activation_id: str
    phone_number: str
    service: str
    country: int
    platform: str
    status: str = "pending"
    sms_codes: List[str] = []
    cost: float
    is_reactivation: bool = False
    reactivation_cost: Optional[float] = None
    parent_activation_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    expires_at: datetime
    completed_at: Optional[datetime] = None

class Affiliate(BaseModel):
    user_id: str
    referral_code: str
    total_referrals: int = 0
    total_commission: float = 0.0
    pending_commission: float = 0.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Referral(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    affiliate_user_id: str
    referred_user_id: str
    commission_earned: float = 0.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class WalletAddRequest(BaseModel):
    amount: float = Field(gt=0)
    user_id: str

class AdminSettings(BaseModel):
    profit_margin: float = 0.20
    low_balance_threshold: float = 100.0
    reactivation_fee_percent: float = 0.50
    affiliate_commission_percent: float = 0.10

# Root Route
@api_router.get("/")
async def root():
    return {
        "message": "NUV PRO API - Sistema de Números Virtuais",
        "status": "online",
        "version": "1.0.0"
    }

# Helper functions
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

# Auth Routes
@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Email ou senha incorretos")
    
    if not user.get("password"):
        raise HTTPException(status_code=401, detail="Usuário sem senha configurada")
    
    if not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Email ou senha incorretos")
    
    token = create_access_token({"sub": user["id"], "role": user["role"]})
    user.pop("password", None)
    
    return {"token": token, "user": user}

@api_router.post("/auth/register-full")
async def register_full(user_data: UserRegisterFull):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    user = User(
        name=user_data.name,
        email=user_data.email,
        password=get_password_hash(user_data.password),
        balance=0.0
    )
    
    await db.users.insert_one(user.model_dump())
    
    token = create_access_token({"sub": user.id, "role": user.role})
    user_dict = user.model_dump()
    user_dict.pop("password")
    
    return {"token": token, "user": user_dict}

@api_router.get("/auth/me/{user_id}")
async def get_current_user(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return user

@api_router.get("/auth/telegram")
async def telegram_auth():
    return {
        "message": "Telegram OAuth integration - Configure with Emergent-managed auth",
        "auth_url": "https://oauth.telegram.org/auth"
    }

@api_router.post("/auth/register", response_model=User)
async def register_user(name: str, email: EmailStr):
    user = User(name=name, email=email)
    await db.users.insert_one(user.model_dump())
    return user

@api_router.get("/auth/demo-user")
async def get_or_create_demo_user():
    demo_user = await db.users.find_one({"id": "demo-user-123"}, {"_id": 0})
    if not demo_user:
        user = User(
            id="demo-user-123",
            name="Demo User",
            email="demo@nuvpro.com",
            balance=50.0
        )
        await db.users.insert_one(user.model_dump())
        return user.model_dump()
    return demo_user

@api_router.post("/auth/create-demo-accounts")
async def create_demo_accounts():
    # Create demo user
    demo_user = await db.users.find_one({"email": "user@nuvpro.com"})
    if not demo_user:
        user = User(
            name="Demo User",
            email="user@nuvpro.com",
            password=get_password_hash("user123"),
            balance=50.0,
            role="user"
        )
        await db.users.insert_one(user.model_dump())
    
    # Create demo admin
    demo_admin = await db.users.find_one({"email": "admin@nuvpro.com"})
    if not demo_admin:
        admin = User(
            name="Admin NUV PRO",
            email="admin@nuvpro.com",
            password=get_password_hash("admin123"),
            balance=1000.0,
            role="admin"
        )
        await db.users.insert_one(admin.model_dump())
    
    return {"message": "Demo accounts created successfully"}

# Number Purchase Routes
@api_router.post("/numbers/buy")
async def buy_number(
    request: NumberPurchaseRequest,
    user_id: str,
    background_tasks: BackgroundTasks
):
    try:
        user = await db.users.find_one({"id": user_id})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        sms_client = SMSActivateClient()
        balance_check = await sms_client.check_balance()
        
        if balance_check < 1.0:
            return {"error": "SMS provider balance low", "status": "unavailable"}
        
        number_data = await sms_client.request_number(
            service=request.service,
            country=request.country,
            platform=request.platform
        )
        
        settings = await db.admin_settings.find_one({}) or {"profit_margin": 0.20}
        cost = number_data["cost"] * (1 + settings.get("profit_margin", 0.20))
        
        if user["balance"] < cost:
            raise HTTPException(status_code=402, detail="Insufficient balance")
        
        activation = Activation(
            user_id=user_id,
            activation_id=number_data["activation_id"],
            phone_number=number_data["phone_number"],
            service=request.service,
            country=request.country,
            platform=request.platform,
            cost=cost,
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=15)
        )
        
        await db.activations.insert_one(activation.model_dump())
        await db.users.update_one(
            {"id": user_id},
            {"$inc": {"balance": -cost}}
        )
        
        background_tasks.add_task(start_sms_polling, activation.id, activation.activation_id, db)
        
        return {
            "success": True,
            "activation_id": activation.id,
            "phone_number": activation.phone_number,
            "expires_at": activation.expires_at.isoformat(),
            "cost": cost
        }
        
    except Exception as e:
        logger.error(f"Error buying number: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/activations/{activation_id}")
async def get_activation(activation_id: str):
    activation = await db.activations.find_one({"id": activation_id}, {"_id": 0})
    if not activation:
        raise HTTPException(status_code=404, detail="Activation not found")
    return activation

@api_router.get("/activations/user/{user_id}")
async def get_user_activations(user_id: str, hours: int = 24):
    try:
        # Direct query from database - NO CACHE
        # Don't use time filter, get all for this user
        activations = await db.activations.find({
            "user_id": user_id
        }, {"_id": 0}).sort("created_at", -1).limit(100).to_list(100)
        
        logger.info(f"Found {len(activations)} activations for user {user_id}")
        
        # Simple grouping by parent_activation_id
        grouped = {}
        for act in activations:
            parent_id = act.get("parent_activation_id") or act["id"]
            
            if parent_id not in grouped:
                grouped[parent_id] = {
                    "id": act["id"],
                    "phone_number": act["phone_number"],
                    "service": act["service"],
                    "country": act.get("country", 0),
                    "platform": act["platform"],
                    "status": act["status"],
                    "sms_codes": act.get("sms_codes", []),
                    "cost": act["cost"],
                    "created_at": str(act["created_at"]) if act.get("created_at") else None,
                    "expires_at": str(act.get("expires_at")) if act.get("expires_at") else None,
                    "completed_at": act.get("completed_at"),
                    "reactivations": []
                }
            else:
                # This is a reactivation
                grouped[parent_id]["reactivations"].append({
                    "id": act["id"],
                    "sms_codes": act.get("sms_codes", []),
                    "status": act["status"],
                    "cost": act["cost"],
                    "created_at": str(act["created_at"]) if act.get("created_at") else None,
                    "completed_at": act.get("completed_at")
                })
        
        result = list(grouped.values())
        logger.info(f"Returning {len(result)} grouped activations")
        return result
        
    except Exception as e:
        logger.error(f"Error fetching activations: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Reactivation Route
@api_router.post("/numbers/reactivate/{activation_id}")
async def reactivate_number(activation_id: str, background_tasks: BackgroundTasks):
    try:
        original = await db.activations.find_one({"id": activation_id})
        if not original:
            raise HTTPException(status_code=404, detail="Ativação não encontrada")
        
        user = await db.users.find_one({"id": original["user_id"]})
        if not user:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        settings = await db.admin_settings.find_one({}) or {"reactivation_fee_percent": 0.50}
        reactivation_cost = original["cost"] * settings.get("reactivation_fee_percent", 0.50)
        
        if user["balance"] < reactivation_cost:
            raise HTTPException(status_code=402, detail="Saldo insuficiente para reativar")
        
        sms_client = SMSActivateClient()
        number_data = await sms_client.request_number(
            service=original["service"],
            country=original["country"],
            platform=original["platform"]
        )
        
        # Create new activation linked to parent
        parent_id = original.get("parent_activation_id") or original["id"]
        
        activation = Activation(
            user_id=original["user_id"],
            activation_id=number_data["activation_id"],
            phone_number=original["phone_number"],
            service=original["service"],
            country=original["country"],
            platform=original["platform"],
            cost=reactivation_cost,
            is_reactivation=True,
            reactivation_cost=reactivation_cost,
            parent_activation_id=parent_id,
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=15)
        )
        
        await db.activations.insert_one(activation.model_dump())
        await db.users.update_one(
            {"id": original["user_id"]},
            {"$inc": {"balance": -reactivation_cost}}
        )
        
        background_tasks.add_task(start_sms_polling, activation.id, activation.activation_id, db)
        
        return {
            "success": True,
            "activation_id": activation.id,
            "parent_id": parent_id,
            "phone_number": activation.phone_number,
            "cost": reactivation_cost,
            "expires_at": activation.expires_at.isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error reactivating number: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/activations/{activation_id}/refund")
async def manual_refund(activation_id: str):
    try:
        activation = await db.activations.find_one({"id": activation_id})
        if not activation:
            raise HTTPException(status_code=404, detail="Ativação não encontrada")
        
        if activation["status"] != "pending":
            raise HTTPException(status_code=400, detail="Apenas ativações pendentes podem ser estornadas")
        
        await db.activations.update_one(
            {"id": activation_id},
            {"$set": {"status": "refunded"}}
        )
        
        await db.users.update_one(
            {"id": activation["user_id"]},
            {"$inc": {"balance": activation["cost"]}}
        )
        
        logger.info(f"Manual refund for activation {activation_id}: R$ {activation['cost']}")
        
        return {"success": True, "refunded_amount": activation["cost"]}
        
    except Exception as e:
        logger.error(f"Error processing refund: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Affiliate Routes
@api_router.get("/affiliates/{user_id}")
async def get_affiliate_info(user_id: str):
    affiliate = await db.affiliates.find_one({"user_id": user_id}, {"_id": 0})
    
    if not affiliate:
        referral_code = str(uuid.uuid4())[:8]
        affiliate = Affiliate(
            user_id=user_id,
            referral_code=referral_code
        )
        await db.affiliates.insert_one(affiliate.model_dump())
        return affiliate.model_dump()
    
    return affiliate

@api_router.get("/affiliates/{user_id}/referrals")
async def get_affiliate_referrals(user_id: str):
    referrals = await db.referrals.find({"affiliate_user_id": user_id}, {"_id": 0}).to_list(100)
    
    detailed_referrals = []
    for ref in referrals:
        user = await db.users.find_one({"id": ref["referred_user_id"]}, {"_id": 0, "password": 0})
        if user:
            detailed_referrals.append({
                **ref,
                "referred_user": user
            })
    
    return detailed_referrals

@api_router.post("/auth/register-with-referral")
async def register_with_referral(user_data: UserRegisterFull, referral_code: Optional[str] = None):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    user = User(
        name=user_data.name,
        email=user_data.email,
        password=get_password_hash(user_data.password),
        balance=0.0
    )
    
    await db.users.insert_one(user.model_dump())
    
    if referral_code:
        affiliate = await db.affiliates.find_one({"referral_code": referral_code})
        if affiliate:
            referral = Referral(
                affiliate_user_id=affiliate["user_id"],
                referred_user_id=user.id
            )
            await db.referrals.insert_one(referral.model_dump())
            await db.affiliates.update_one(
                {"user_id": affiliate["user_id"]},
                {"$inc": {"total_referrals": 1}}
            )
    
    token = create_access_token({"sub": user.id, "role": user.role})
    user_dict = user.model_dump()
    user_dict.pop("password")
    
    return {"token": token, "user": user_dict}

# Wallet Routes
@api_router.post("/wallet/add")
async def add_balance(request: WalletAddRequest):
    try:
        syncpay_client = SyncPayClient()
        qr_generator = PIXQRCodeGenerator()
        
        payment_data = await syncpay_client.create_payment(
            amount=request.amount,
            user_id=request.user_id
        )
        
        if not payment_data.get("success"):
            raise HTTPException(status_code=400, detail="Failed to create payment")
        
        brcode = payment_data["data"]["brcode"]
        qr_image = qr_generator.generate_from_brcode(brcode)
        
        transaction = {
            "id": str(uuid.uuid4()),
            "user_id": request.user_id,
            "amount": request.amount,
            "status": "pending",
            "payment_id": payment_data["data"]["id"],
            "qr_code": qr_image,
            "brcode": brcode,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.transactions.insert_one(transaction)
        
        return {
            "transaction_id": transaction["id"],
            "qr_code": qr_image,
            "brcode": brcode,
            "amount": request.amount
        }
        
    except Exception as e:
        logger.error(f"Error adding balance: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/wallet/balance/{user_id}")
async def get_balance(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"balance": user.get("balance", 0.0)}

# Webhook Routes
@api_router.post("/webhook/syncpay")
async def syncpay_webhook(request: Request):
    try:
        body = await request.body()
        signature = request.headers.get("X-Signature")
        timestamp = request.headers.get("X-Timestamp")
        
        webhook_secret = os.getenv("SYNCPAY_WEBHOOK_SECRET", "demo_secret")
        expected_sig = hmac.new(
            webhook_secret.encode(),
            f"{timestamp}.{body.decode()}".encode(),
            hashlib.sha256
        ).hexdigest()
        
        if not hmac.compare_digest(signature or "", expected_sig):
            raise HTTPException(status_code=401, detail="Invalid signature")
        
        data = await request.json()
        
        if data.get("status") == "confirmed":
            transaction = await db.transactions.find_one({"payment_id": data["id"]})
            if transaction:
                await db.users.update_one(
                    {"id": transaction["user_id"]},
                    {"$inc": {"balance": transaction["amount"]}}
                )
                await db.transactions.update_one(
                    {"id": transaction["id"]},
                    {"$set": {"status": "completed"}}
                )
        
        return {"status": "received"}
        
    except Exception as e:
        logger.error(f"Webhook error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Admin Routes
@api_router.get("/admin/settings")
async def get_admin_settings():
    settings = await db.admin_settings.find_one({}, {"_id": 0})
    return settings or {"profit_margin": 0.20, "low_balance_threshold": 100.0}

@api_router.post("/admin/settings")
async def update_admin_settings(profit_margin: float, low_balance_threshold: float):
    await db.admin_settings.update_one(
        {},
        {"$set": {"profit_margin": profit_margin, "low_balance_threshold": low_balance_threshold}},
        upsert=True
    )
    return {"success": True}

@api_router.get("/admin/users")
async def get_all_users():
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    return users

@api_router.get("/admin/logs")
async def get_logs():
    logs = await db.activations.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return logs

@api_router.get("/admin/stats")
async def get_admin_stats():
    total_users = await db.users.count_documents({})
    total_activations = await db.activations.count_documents({})
    total_reactivations = await db.activations.count_documents({"is_reactivation": True})
    total_revenue = await db.transactions.aggregate([
        {"$match": {"status": "completed"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]).to_list(1)
    
    total_commission_paid = await db.affiliates.aggregate([
        {"$group": {"_id": None, "total": {"$sum": "$total_commission"}}}
    ]).to_list(1)
    
    top_affiliates = await db.affiliates.find({}, {"_id": 0}).sort("total_commission", -1).limit(10).to_list(10)
    
    for aff in top_affiliates:
        user = await db.users.find_one({"id": aff["user_id"]}, {"_id": 0, "password": 0})
        aff["user_info"] = user
    
    return {
        "total_users": total_users,
        "total_activations": total_activations,
        "total_reactivations": total_reactivations,
        "total_revenue": total_revenue[0]["total"] if total_revenue else 0,
        "total_commission_paid": total_commission_paid[0]["total"] if total_commission_paid else 0,
        "top_affiliates": top_affiliates
    }

@api_router.post("/admin/settings")
async def update_admin_settings(
    profit_margin: float,
    low_balance_threshold: float,
    reactivation_fee_percent: Optional[float] = 0.50,
    affiliate_commission_percent: Optional[float] = 0.10
):
    await db.admin_settings.update_one(
        {},
        {
            "$set": {
                "profit_margin": profit_margin,
                "low_balance_threshold": low_balance_threshold,
                "reactivation_fee_percent": reactivation_fee_percent,
                "affiliate_commission_percent": affiliate_commission_percent
            }
        },
        upsert=True
    )
    return {"success": True}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()