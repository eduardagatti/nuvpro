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
    sms_code: Optional[str] = None
    cost: float
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    expires_at: datetime

class WalletAddRequest(BaseModel):
    amount: float = Field(gt=0)
    user_id: str

class AdminSettings(BaseModel):
    profit_margin: float = 0.20
    low_balance_threshold: float = 100.0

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
        balance=50.0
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
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=20)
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
async def get_user_activations(user_id: str):
    activations = await db.activations.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    return activations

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
    total_revenue = await db.transactions.aggregate([
        {"$match": {"status": "completed"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]).to_list(1)
    
    return {
        "total_users": total_users,
        "total_activations": total_activations,
        "total_revenue": total_revenue[0]["total"] if total_revenue else 0
    }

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