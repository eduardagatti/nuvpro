import asyncio
import logging
from datetime import datetime, timezone
from services.sms_activate_client import SMSActivateClient

logger = logging.getLogger(__name__)

async def start_sms_polling(activation_id: str, sms_activation_id: str, db):
    sms_client = SMSActivateClient()
    max_attempts = 120
    attempt = 0
    
    while attempt < max_attempts:
        try:
            status_data = await sms_client.get_sms_status(sms_activation_id)
            
            if status_data["status"] == "received" and status_data["code"]:
                await db.activations.update_one(
                    {"id": activation_id},
                    {
                        "$set": {
                            "status": "completed",
                            "sms_code": status_data["code"]
                        }
                    }
                )
                logger.info(f"SMS received for activation {activation_id}: {status_data['code']}")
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