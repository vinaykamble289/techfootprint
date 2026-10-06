"""
Logging configuration.
Uses stdlib logging with a clean JSON-like format.
structlog is optional — if installed it enhances output, but the app
works perfectly without it.
"""
import logging
import sys


def configure_logging(log_level: str = "INFO") -> None:
    """Configure root logger. Call once at application startup."""
    level = getattr(logging, log_level.upper(), logging.INFO)

    # Root handler — single stream handler to stdout
    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(level)
    handler.setFormatter(
        logging.Formatter(
            fmt="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
            datefmt="%Y-%m-%dT%H:%M:%S",
        )
    )

    root = logging.getLogger()
    # Remove any handlers uvicorn already attached before we configure
    root.handlers.clear()
    root.setLevel(level)
    root.addHandler(handler)

    # Suppress noisy third-party loggers
    for noisy in [
        "uvicorn.access",
        "sqlalchemy.engine",
        "httpx",
        "httpcore",
        "multipart",
    ]:
        logging.getLogger(noisy).setLevel(logging.WARNING)


def get_logger(name: str = __name__) -> logging.Logger:
    """Return a standard library logger. Drop-in for structlog.get_logger()."""
    return logging.getLogger(name)
