import httpx
import logging
from typing import Optional, Dict, Any
import os

logger = logging.getLogger(__name__)

class SMSActivateClient:
    def __init__(self):
        self.api_key = os.getenv("SMS_ACTIVATE_API_KEY", "demo_key")
        self.base_url = "https://api.sms-activate.org/stubs/handler_api.php"
        self.demo_mode = self.api_key == "demo_key"
    
    async def check_balance(self) -> float:
        if self.demo_mode:
            return 100.0
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    self.base_url,
                    params={"api_key": self.api_key, "action": "getBalance"}
                )
                data = response.json()
                return float(data.get("balance", 0))
        except Exception as e:
            logger.error(f"Error checking balance: {str(e)}")
            return 0.0
    
    async def request_number(
        self,
        service: str,
        country: int,
        platform: str
    ) -> Dict[str, Any]:
        if self.demo_mode:
            import uuid
            return {
                "activation_id": str(uuid.uuid4())[:8],
                "phone_number": f"+5511{str(uuid.uuid4().int)[:8]}",
                "cost": 2.50
            }
        
        try:
            service_map = {
                "telegram": "tg",
                "whatsapp": "wa",
                "both": "tg"
            }
            
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    self.base_url,
                    params={
                        "api_key": self.api_key,
                        "action": "getNumber",
                        "service": service_map.get(service, service),
                        "country": country
                    }
                )
                
                data = response.text
                if "ACCESS_NUMBER" in data:
                    parts = data.split(":")
                    return {
                        "activation_id": parts[1],
                        "phone_number": parts[2],
                        "cost": 2.50
                    }
                
                raise ValueError(f"Failed to get number: {data}")
        
        except Exception as e:
            logger.error(f"Error requesting number: {str(e)}")
            raise
    
    async def get_sms_status(self, activation_id: str) -> Dict[str, Any]:
        if self.demo_mode:
            import random
            if random.random() > 0.7:
                return {
                    "status": "received",
                    "code": f"{random.randint(100000, 999999)}"
                }
            return {"status": "waiting", "code": None}
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    self.base_url,
                    params={
                        "api_key": self.api_key,
                        "action": "getStatus",
                        "id": activation_id
                    }
                )
                
                data = response.text
                
                if "STATUS_OK" in data:
                    code = data.split(":")[1]
                    return {"status": "received", "code": code}
                elif "STATUS_WAIT_CODE" in data:
                    return {"status": "waiting", "code": None}
                else:
                    return {"status": "unknown", "code": None}
        
        except Exception as e:
            logger.error(f"Error getting SMS status: {str(e)}")
            return {"status": "error", "code": None}