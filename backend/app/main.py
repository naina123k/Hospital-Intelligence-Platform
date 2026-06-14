from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
import logging

from .core.config import settings
from .logging_config import setup_logging
from .api.v1.auth import router as auth_router
from .api.v1.user import router as user_router
from .api.v1.patient import router as patient_router
from .api.v1.doctor import router as doctor_router
from .api.v1.notification import router as notification_router
from .core.redis import RedisCacheManager

# Initialize HIPAA and platform-compliant logging
setup_logging()
logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Aegis Clinical Operating System & AI Decision Support Core Engine",
    version="1.4.2",
    docs_url=f"{settings.API_V1_STR}/docs",
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Enforce secure CORS guidelines as per enterprise safety directives
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    logger.info("Initializing Aegis Hospital Intelligence services...")
    # Trigger Redis caching warmups
    RedisCacheManager.get_client()
    logger.info("Aegis platform components successfully bootstrapped.")

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("De-allocating Aegis active resources and database connection hooks...")

# Mount modular router systems
app.include_router(auth_router, prefix=f"{settings.API_V1_STR}/auth", tags=["Authentication & HIPAA Auditable Security"])
app.include_router(user_router, prefix=f"{settings.API_V1_STR}", tags=["User Management"])
app.include_router(patient_router, prefix=f"{settings.API_V1_STR}", tags=["Patient Profile Management"])
app.include_router(doctor_router, prefix=f"{settings.API_V1_STR}", tags=["Clinician & Doctor Profile Management"])
app.include_router(notification_router, prefix=f"{settings.API_V1_STR}", tags=["Transactional Notifications"])

@app.get("/api/health", tags=["Health Diagnostics"])
async def health_check():
    """
    Prometheus and container target service probe endpoint.
    """
    redis_alive = False
    try:
        redis_alive = RedisCacheManager.get_client().ping()
    except Exception:
        pass

    return {
        "status": "healthy",
        "version": "1.4.2",
        "cache_service": "ONLINE" if redis_alive else "OFFLINE",
        "rbac_policies": "ACTIVE"
    }
