import asyncio
import logging
from datetime import datetime, timezone
from services.sms_activate_client import SMSActivateClient

logger = logging.getLogger(__name__)

async def start_sms_polling(activation_id: str, sms_activation_id: str, db):
    sms_client = SMSActivateClient()
    max_attempts = 180
    attempt = 0
    
    while attempt < max_attempts:
        try:
            status_data = await sms_client.get_sms_status(sms_activation_id)
            
            if status_data["status"] == "received" and status_data["code"]:
                # Save permanently with timestamp
                completed_at = datetime.now(timezone.utc).isoformat()
                
                await db.activations.update_one(
                    {"id": activation_id},
                    {
                        "$set": {
                            "status": "completed",
                            "completed_at": completed_at
                        },
                        "$push": {
                            "sms_codes": status_data["code"]
                        }
                    }
                )
                logger.info(f"SMS received and saved for activation {activation_id}: {status_data['code']}")
                
                # Process affiliate commission if this is NOT a reactivation
                activation = await db.activations.find_one({"id": activation_id})
                if activation and not activation.get("is_reactivation", False):
                    referral = await db.referrals.find_one({"referred_user_id": activation["user_id"]})
                    if referral:
                        settings = await db.admin_settings.find_one({}) or {"affiliate_commission_percent": 0.10}
                        commission = activation["cost"] * settings.get("affiliate_commission_percent", 0.10)
                        
                        await db.affiliates.update_one(
                            {"user_id": referral["affiliate_user_id"]},
                            {
                                "$inc": {
                                    "total_commission": commission,
                                    "pending_commission": commission
                                }
                            }
                        )
                        
                        await db.users.update_one(
                            {"id": referral["affiliate_user_id"]},
                            {"$inc": {"balance": commission}}
                        )
                        
                        await db.referrals.update_one(
                            {"id": referral["id"]},
                            {"$inc": {"commission_earned": commission}}
                        )
                        
                        logger.info(f"Commission paid: R$ {commission:.2f} to affiliate {referral['affiliate_user_id']}")
                
                return
            
            await asyncio.sleep(5)
            attempt += 1
        
        except Exception as e:
            logger.error(f"Error polling SMS: {str(e)}")
            await asyncio.sleep(5)
            attempt += 1
    
    activation = await db.activations.find_one({"id": activation_id})
    if activation and activation["status"] == "pending":
        await db.activations.update_one(
            {"id": activation_id},
            {"$set": {"status": "expired"}}
        )
        
        await db.users.update_one(
            {"id": activation["user_id"]},
            {"$inc": {"balance": activation["cost"]}}
        )
        
        logger.info(f"Activation {activation_id} expired, refund issued")