"""
Application configuration — reads from environment variables / .env file.
Field names match the existing .env exactly so no .env changes are needed.
extra="ignore" ensures unknown env vars never crash startup.
"""
from pydantic_settings import BaseSettings
from pydantic import Field
from typing import Optional


class Settings(BaseSettings):
    # ── Database ───────────────────────────────────────────────────────────────
    # Primary connection used by the app (pooler / direct)
    database_url: str = Field(
        default="postgresql://postgres:postgres@localhost:5432/techfootprint",
        alias="DATABASE_URL",
    )
    # Direct connection used by Alembic migrations (bypasses PgBouncer)
    direct_url: Optional[str] = Field(default=None, alias="DIRECT_URL")

    # ── Auth ───────────────────────────────────────────────────────────────────
    jwt_secret: str = Field(
        default="change-this-to-a-long-random-string-in-production",
        alias="JWT_SECRET",
    )
    jwt_algorithm: str = Field(default="HS256", alias="JWT_ALGORITHM")
    access_token_expire_minutes: int = Field(
        default=30, alias="ACCESS_TOKEN_EXPIRE_MINUTES"
    )

    # ── Redis ──────────────────────────────────────────────────────────────────
    redis_url: str = Field(default="redis://localhost:6379/0", alias="REDIS_URL")

    # ── Message broker (Celery) ────────────────────────────────────────────────
    rabbitmq_url: str = Field(
        default="amqp://guest:guest@localhost:5672/", alias="RABBITMQ_URL"
    )

    # ── Email ──────────────────────────────────────────────────────────────────
    email_enabled: bool = Field(default=False, alias="EMAIL_ENABLED")
    smtp_host: str = Field(default="smtp.gmail.com", alias="SMTP_HOST")
    smtp_port: int = Field(default=587, alias="SMTP_PORT")
    smtp_user: str = Field(default="", alias="SMTP_USER")
    smtp_pass: str = Field(default="", alias="SMTP_PASS")
    smtp_from_name: str = Field(default="TechFootPrint", alias="SMTP_FROM_NAME")
    smtp_from_email: str = Field(default="noreply@techfootprint.io", alias="SMTP_FROM_EMAIL")

    # ── AI / LLM — OpenRouter ─────────────────────────────────────────────────
    openrouter_api_key: Optional[str] = Field(default=None, alias="OPENROUTER_API_KEY")
    openrouter_model: str = Field(
        default="meta-llama/llama-3.1-8b-instruct:free",
        alias="OPENROUTER_MODEL",
    )

    # ── GitHub ─────────────────────────────────────────────────────────────────
    github_token: Optional[str] = Field(default=None, alias="GITHUB_TOKEN")
    github_client_id: Optional[str] = Field(default=None, alias="GITHUB_CLIENT_ID")
    github_client_secret: Optional[str] = Field(default=None, alias="GITHUB_CLIENT_SECRET")

    # ── AI / LLM (optional — platform works without these) ────────────────────
    openai_api_key: Optional[str] = Field(default=None, alias="OPENAI_API_KEY")
    gemini_api_key: Optional[str] = Field(default=None, alias="GEMINI_API_KEY")
    ollama_base_url: str = Field(
        default="http://localhost:11434", alias="OLLAMA_BASE_URL"
    )
    llm_provider: str = Field(default="none", alias="LLM_PROVIDER")
    llm_model: str = Field(default="gpt-3.5-turbo", alias="LLM_MODEL")

    # ── Observability ──────────────────────────────────────────────────────────
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")
    enable_metrics: bool = Field(default=True, alias="ENABLE_METRICS")
    sentry_dsn: Optional[str] = Field(default=None, alias="SENTRY_DSN")

    # ── Rate limiting ──────────────────────────────────────────────────────────
    rate_limit_per_minute: int = Field(default=60, alias="RATE_LIMIT_PER_MINUTE")
    rate_limit_chatbot_per_minute: int = Field(
        default=20, alias="RATE_LIMIT_CHATBOT_PER_MINUTE"
    )

    # ── Feature flags ─────────────────────────────────────────────────────────
    enable_github_analysis: bool = Field(default=True, alias="ENABLE_GITHUB_ANALYSIS")
    enable_placement_matching: bool = Field(
        default=True, alias="ENABLE_PLACEMENT_MATCHING"
    )
    enable_gap_analysis: bool = Field(default=True, alias="ENABLE_GAP_ANALYSIS")
    enable_chatbot: bool = Field(default=True, alias="ENABLE_CHATBOT")

    # ── Convenience properties ─────────────────────────────────────────────────
    # These provide both snake_case and UPPER_CASE access so existing call-sites
    # (auth service, celery_app, email service, database.py) keep working without
    # any changes to those files.

    # database.py uses settings.app_db_url
    @property
    def app_db_url(self) -> str:
        return self.database_url

    # auth service uses settings.JWT_SECRET / settings.JWT_ALGORITHM
    @property
    def JWT_SECRET(self) -> str:           # noqa: N802
        return self.jwt_secret

    @property
    def JWT_ALGORITHM(self) -> str:        # noqa: N802
        return self.jwt_algorithm

    @property
    def ACCESS_TOKEN_EXPIRE_MINUTES(self) -> int:  # noqa: N802
        return self.access_token_expire_minutes

    # celery_app.py uses settings.RABBITMQ_URL / settings.REDIS_URL
    @property
    def RABBITMQ_URL(self) -> str:         # noqa: N802
        return self.rabbitmq_url

    @property
    def REDIS_URL(self) -> str:            # noqa: N802
        return self.redis_url

    # email service uses settings.SMTP_* / settings.EMAIL_ENABLED
    @property
    def EMAIL_ENABLED(self) -> bool:       # noqa: N802
        return self.email_enabled

    @property
    def SMTP_HOST(self) -> str:            # noqa: N802
        return self.smtp_host

    @property
    def SMTP_PORT(self) -> int:            # noqa: N802
        return self.smtp_port

    @property
    def SMTP_USER(self) -> str:            # noqa: N802
        return self.smtp_user

    @property
    def SMTP_PASS(self) -> str:            # noqa: N802
        return self.smtp_pass

    @property
    def SMTP_FROM_NAME(self) -> str:       # noqa: N802
        return self.smtp_from_name

    @property
    def SMTP_FROM_EMAIL(self) -> str:      # noqa: N802
        return self.smtp_from_email

    # intelligence routes use settings.github_token (already lowercase — kept for clarity)
    @property
    def GITHUB_TOKEN(self) -> Optional[str]:  # noqa: N802
        return self.github_token

    @property
    def OPENROUTER_API_KEY(self) -> Optional[str]:  # noqa: N802
        return self.openrouter_api_key

    @property
    def OPENROUTER_MODEL(self) -> str:  # noqa: N802
        return self.openrouter_model

    # legacy snake_case aliases used by older call-sites
    @property
    def secret_key(self) -> str:
        return self.jwt_secret

    @property
    def algorithm(self) -> str:
        return self.jwt_algorithm

    @property
    def smtp_password(self) -> str:
        return self.smtp_pass

    @property
    def from_email(self) -> str:
        return self.smtp_from_email

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
        # Ignore any env vars not declared above — prevents crashes from
        # unrecognised keys (e.g. SUPABASE_DB_URL, future additions).
        "extra": "ignore",
        # Allow population by both field name and alias
        "populate_by_name": True,
    }


settings = Settings()
