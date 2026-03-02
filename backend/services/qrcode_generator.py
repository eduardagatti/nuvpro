import qrcode
from io import BytesIO
import base64
import logging

logger = logging.getLogger(__name__)

class PIXQRCodeGenerator:
    def generate_from_brcode(self, brcode: str) -> str:
        try:
            qr = qrcode.QRCode(
                version=None,
                error_correction=qrcode.constants.ERROR_CORRECT_M,
                box_size=10,
                border=2,
            )
            
            qr.add_data(brcode)
            qr.make(fit=True)
            
            img = qr.make_image(fill_color="black", back_color="white")
            img_buffer = BytesIO()
            img.save(img_buffer, format="PNG")
            
            return base64.b64encode(img_buffer.getvalue()).decode()
        
        except Exception as e:
            logger.error(f"Error generating QR code: {str(e)}")
            raise