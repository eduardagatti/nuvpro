import httpx
import hmac
import hashlib
import json
import logging
from typing import Dict, Any
from datetime import datetime
import os
import uuid

logger = logging.getLogger(__name__)

class SyncPayClient:
    def __init__(self):
        self.api_key = os.getenv("SYNCPAY_API_KEY", "demo_key")
        self.secret_key = os.getenv("SYNCPAY_SECRET_KEY", "demo_secret")
        self.base_url = os.getenv("SYNCPAY_BASE_URL", "https://api.syncpay.com/v1")
        self.demo_mode = self.api_key == "demo_key"
    
    def _generate_signature(self, payload: Dict[str, Any], timestamp: str) -> str:
        message = f"{timestamp}:{json.dumps(payload, separators=(',', ':'), sort_keys=True)}"
        signature = hmac.new(
            self.secret_key.encode('utf-8'),
            message.encode('utf-8'),
            hashlib.sha256
        ).hexdigest()
        return signature
    
    async def create_payment(self, amount: float, user_id: str) -> Dict[str, Any]:
        if self.demo_mode:
            brcode = f"00020126580014br.gov.bcb.pix{uuid.uuid4().hex[:32]}"
            return {
                "success": True,
                "data": {
                    "id": str(uuid.uuid4()),
                    "brcode": brcode,
                    "amount": amount,
                    "status": "pending"
                }
            }
        
        try:
            timestamp = str(int(datetime.utcnow().timestamp()))
            payload = {
                "amount": amount,
                "currency": "BRL",
                "external_id": user_id,
                "notification_url": os.getenv("WEBHOOK_URL", "")
            }
            
            signature = self._generate_signature(payload, timestamp)
            
            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
                "X-Signature": signature,
                "X-Timestamp": timestamp
            }
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/payments/pix/create",
                    json=payload,
                    headers=headers,
                    timeout=30
                )
                
                if response.status_code in [200, 201]:
                    return {"success": True, "data": response.json().get("data", {})}
                else:
                    return {"success": False, "error": response.text}
        
        except Exception as e:
            logger.error(f"Error creating payment: {str(e)}")
            return {"success": False, "error": str(e)}