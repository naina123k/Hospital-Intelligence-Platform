import redis
import logging
from typing import Optional
from .config import settings

logger = logging.getLogger(__name__)

class RedisCacheManager:
    _client: Optional[redis.Redis] = None

    @classmethod
    def get_client(cls) -> redis.Redis:
        if cls._client is None:
            redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/0"
            try:
                cls._client = redis.Redis.from_url(
                    redis_url,
                    decode_responses=True,
                    socket_connect_timeout=3,
                    socket_timeout=3
                )
                cls._client.ping()
                logger.info("Aegis DB local Cache (Redis) connected securely on socket pool.")
            except Exception as e:
                logger.error(f"Failed to connect to Redis cache at {redis_url}: {e}")
                # Provide a mock fallback if Redis is offline during early development setups
                logger.warning("Deploying memory cache dictionary fallback for developer server sandbox.")
                class MockRedis:
                    def __init__(self):
                        self.store = {}
                    def get(self, key):
                        return self.store.get(key)
                    def set(self, key, value, ex=None):
                        self.store[key] = value
                        return True
                    def ping(self):
                        return True
                cls._client = MockRedis() # type: ignore
        return cls._client

    @classmethod
    def get(cls, key: str) -> Optional[str]:
        try:
            return cls.get_client().get(key)
        except Exception as e:
            logger.error(f"Redis get operation failed for key {key}: {e}")
            return None

    @classmethod
    def set(cls, key: str, value: str, ex_seconds: Optional[int] = None) -> bool:
        try:
            cls.get_client().set(key, value, ex=ex_seconds)
            return True
        except Exception as e:
            logger.error(f"Redis set operation failed for key {key}: {e}")
            return False
