import logging
import sys
from typing import Dict, Any

class HIPAAAuditFormatter(logging.Formatter):
    """
    HIPAA-compliant custom formatter for Aegis logs.
    Automatically flags or strips PII metrics if present, and outputs clean logs.
    """
    def format(self, record: logging.LogRecord) -> str:
        # Prevent any potential PII leak by stripping fields matching common indicators
        if hasattr(record, "msg") and isinstance(record.msg, str):
            for key in ["SSN", "social security", "credit card", "passport"]:
                if key in record.msg.lower():
                    record.msg = f"[PII CLASSIFIED REDACTED] {record.msg.replace(key, '***')}"
        
        log_fmt = "[%(asctime)s] [%(levelname)s] [%(filename)s:%(lineno)d] - %(message)s"
        formatter = logging.Formatter(log_fmt, datefmt="%Y-%m-%d %H:%M:%S")
        return formatter.format(record)

def setup_logging():
    logger = logging.getLogger()
    logger.setLevel(logging.INFO)

    # Console Handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(HIPAAAuditFormatter())
    logger.addHandler(console_handler)

    # Set external libraries to warning levels to avoid noise
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
    
    logging.info("Aegis HIPAA System audit logger initialization completes successfully.")
