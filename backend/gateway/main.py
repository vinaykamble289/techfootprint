"""
TechFootPrint — Institutional Intelligence Platform
FastAPI application entry point.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from gateway.routes import (
    auth, users, platforms, analytics, portfolio,
    mentoring, management, admin, dashboard,
    discussions, submissions, suggestions,
)
from gateway.routes import faculty_students
from gateway.routes import college
from gateway.routes import chat
from gateway.routes import intelligence

from shared.logging_config import configure_logging
from shared.middleware import (
    RequestIDMiddleware,
    RequestLoggingMiddleware,
    SecurityHeadersMiddleware,
)
from shared.config import settings

# ── Logging must be configured before anything else ───────────────────────────
configure_logging(log_level=settings.log_level)

# ── Application factory ────────────────────────────────────────────────────────
app = FastAPI(
    title="TechFootPrint — Institutional Intelligence Platform",
    description=(
        "AI-powered platform that transforms student coding, GitHub, and academic "
        "activity into employability intelligence, placement readiness scores, "
        "curriculum gap analysis, and management-level decision analytics."
    ),
    version="3.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

# ── Middleware (order matters — outermost wraps innermost) ────────────────────
# CORS must be outermost so preflight and WS upgrades are handled first.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID"],
)

# Custom middleware runs inside CORS
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(RequestIDMiddleware)

# ── Prometheus metrics (optional) ─────────────────────────────────────────────
if settings.enable_metrics:
    try:
        from prometheus_fastapi_instrumentator import Instrumentator
        Instrumentator(
            should_group_status_codes=True,
            should_ignore_untemplated=True,
            excluded_handlers=["/health", "/metrics"],
        ).instrument(app).expose(app, endpoint="/metrics")
    except ImportError:
        pass  # prometheus_fastapi_instrumentator not installed — skip silently

# ── Routers ────────────────────────────────────────────────────────────────────
app.include_router(auth.router,             prefix="/auth",         tags=["Authentication"])
app.include_router(users.router,            prefix="/users",        tags=["Users"])
app.include_router(platforms.router,        prefix="/platforms",    tags=["Platforms"])
app.include_router(analytics.router,        prefix="/analytics",    tags=["Analytics"])
app.include_router(portfolio.router,        prefix="/portfolio",    tags=["Portfolio"])
app.include_router(mentoring.router,        prefix="/mentoring",    tags=["Mentoring"])
app.include_router(management.router,       prefix="/management",   tags=["Management"])
app.include_router(admin.router,            prefix="/admin",        tags=["Admin"])
app.include_router(dashboard.router,        prefix="/dashboard",    tags=["Dashboard"])
app.include_router(discussions.router,      prefix="/api",          tags=["Discussions"])
app.include_router(submissions.router,      prefix="/api",          tags=["Submissions"])
app.include_router(suggestions.router,      prefix="/api",          tags=["Suggestions"])
app.include_router(faculty_students.router, prefix="/faculty",      tags=["Faculty"])
app.include_router(college.router,          prefix="/college",      tags=["College"])
app.include_router(chat.router,             prefix="/chat",         tags=["Chat"])
app.include_router(intelligence.router,     prefix="/intelligence", tags=["Intelligence"])


# ── Health & root ──────────────────────────────────────────────────────────────
@app.get("/", tags=["System"])
async def root():
    return {
        "name": "TechFootPrint Intelligence Platform",
        "version": "3.0.0",
        "docs": "/docs",
        "status": "operational",
    }


@app.get("/health", tags=["System"])
async def health_check():
    return {"status": "healthy", "version": "3.0.0"}
