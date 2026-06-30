from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    MQTT_HOST: str = "localhost"
    MQTT_PORT: int = 1883
    MQTT_USERNAME: str = ""
    MQTT_PASSWORD: str = ""
    MQTT_TOPIC: str = "smartpf/device/+/data"
    MQTT_USE_TLS: bool = False

    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/smartpf"

    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_TIMEOUT: int = 30
    DB_POOL_RECYCLE: int = 1800

    DB_SSL_REQUIRE: bool = False

    FP_MIN_OK: float = 0.92
    FP_WARN: float = 0.87
    VOLTAGE_NOMINAL: float = 220.0
    VOLTAGE_TOLERANCE: float = 0.10
    FREQ_NOMINAL: float = 60.0
    FREQ_TOLERANCE: float = 0.5

    ALERT_COOLDOWN_SECONDS: int = 300

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()