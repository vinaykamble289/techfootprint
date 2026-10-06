# System Architecture

## Overview

TechFootPrint is an AI-powered multi-tenant institutional intelligence platform. It follows a gateway-pattern monolith on the backend (single FastAPI process, 16 route groups) with a React SPA on the frontend. A PyTorch deep learning layer is embedded directly in the backend process as a singleton service.

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                 Frontend (React 18 + Vite)              │
│                       Port 5173 / 3000                  │
│                                                         │
│  Zustand (auth, theme)   TanStack Query v5 (data fetch) │
│  React Router v6 (27 pages, role-based guards)          │
└─────────────────────────┬───────────────────────────────┘
                          │ HTTP/REST  (Bearer JWT)
                          │
┌─────────────────────────▼───────────────────────────────┐
│            API Gateway  (FastAPI v3.0.0)                │
│                       Port 8000                         │
│                                                         │
│  Middleware stack (outermost → innermost):              │
│    CORS → SecurityHeaders → RequestLogging → RequestID  │
│                                                         │
│  Route groups (16):                                     │
│  /auth  /users  /platforms  /analytics  /portfolio      │
│  /mentoring  /management  /admin  /dashboard            │
│  /faculty  /college  /chat  /intelligence               │
│  /api/discussions  /api/submissions  /api/suggestions   │
│                                                         │
│  System: GET /  GET /health  GET /metrics (optional)    │
└──┬───────────────────────────────────────────────┬──────┘
   │                                               │
   │  SQLAlchemy ORM                               │  Singleton services
   │                                               │
┌──▼──────────┐  ┌──────────┐  ┌──────────┐  ┌──▼─────────────────────┐
│ PostgreSQL  │  │  Redis   │  │RabbitMQ  │  │   Service Layer        │
│  (Primary)  │  │  (Cache) │  │ (Queue)  │  │                        │
└─────────────┘  └──────────┘  └────┬─────┘  │  auth / user          │
                                    │         │  platform / analytics  │
                               ┌────▼─────┐  │  portfolio / mentoring │
                               │  Celery  │  │  management / admin    │
                               │ Workers  │  │  suggestions (DL+rule) │
                               │          │  │  intelligence (5 engines)│
                               │ - sync   │  │  chat / faculty        │
                               │ - recalc │  └────────────────────────┘
                               └──────────┘
                                               │
                               ┌───────────────▼────────────────────────┐
                               │   Deep Learning Engine (PyTorch)       │
                               │                                        │
                               │   Transformer encoder (from scratch)   │
                               │   1.6M parameters  •  7.4 MB weights  │
                               │   3,433 cached problem embeddings      │
                               │   ~70 ms inference  •  <5% fallback   │
                               │   Online learning via feedback loop    │
                               └────────────────────────────────────────┘
```

---

## Frontend

### Technology
- **Framework:** React 18 + Vite (JSX — no TypeScript)
- **State:** Zustand (`authStore`, `themeStore`)
- **Data fetching:** TanStack Query v5 (React Query)
- **Forms:** React Hook Form
- **Charts:** Recharts
- **Routing:** React Router v6
- **Notifications:** react-hot-toast
- **Icons:** Lucide React

### Route Guards

Three guard components wrap all routes:

| Guard | Behavior |
|---|---|
| `ProtectedRoute` | Requires `isAuthenticated`; redirects to `/login` |
| `RoleRoute` | Requires auth + role in `allowedRoles`; redirects to `/dashboard` |
| `PublicRoute` | Redirects authenticated users to their role's home page |

Role-to-home redirect on login:

| Role | Redirect |
|---|---|
| `super_admin` | `/admin` |
| `faculty` | `/faculty` |
| `management` / `dept_admin` | `/management` |
| `student` | `/dashboard` |

> Self-registration is disabled. `/register` redirects to `/login`. Accounts are created exclusively by super admins or faculty.

### Page Inventory (27 pages)

**Student (any authenticated user):**

| Route | Page |
|---|---|
| `/dashboard` | Dashboard |
| `/platforms` | Platform connection / sync |
| `/problems` | Problem browser |
| `/problems/:platformId/:problemId` | Problem submissions detail |
| `/analytics` | Analytics charts |
| `/suggestions` | AI-powered problem recommendations |
| `/intelligence` | Intelligence dashboard (employability score) |
| `/placement-matcher` | Job description matcher |
| `/github-intelligence` | GitHub profile analysis |
| `/portfolio` | Personal portfolio |
| `/discussions` | Peer discussions list |
| `/discussions/new` | Create discussion |
| `/discussions/:id` | Discussion detail |
| `/submissions` | Submissions tracker |
| `/chat` | Chat |
| `/settings` | User settings |

**Faculty (faculty, dept_admin, management, super_admin):**

| Route | Page |
|---|---|
| `/faculty` | Faculty dashboard |
| `/faculty/students` | Manage students |
| `/my-college` | College overview |

**Management (dept_admin, management, super_admin):**

| Route | Page |
|---|---|
| `/management` | Management dashboard |
| `/gap-analysis` | Skill gap analysis |
| `/chatbot` | RAG management chatbot |

**Super Admin only:**

| Route | Page |
|---|---|
| `/admin` | Super admin dashboard |
| `/admin/colleges` | Manage colleges |
| `/admin/users` | Manage users |
| `/admin/faculty` | Manage faculty |

**Public:**

| Route | Page |
|---|---|
| `/` | Landing page |
| `/portfolio/:slug` | Public portfolio |

---

## Backend

### API Gateway (`gateway/main.py`)

Single FastAPI application (v3.0.0). All 16 routers are registered here with explicit prefixes and tags. Middleware is applied in this order (outermost first):

1. **CORS** — allows `localhost:3000` and `localhost:5173`; exposes `X-Request-ID`
2. **SecurityHeadersMiddleware** — sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, etc.
3. **RequestLoggingMiddleware** — structured JSON request/response logging
4. **RequestIDMiddleware** — generates and attaches `X-Request-ID` to every request

Optional Prometheus metrics exposed at `/metrics` when `settings.enable_metrics = true`.

### Service Layer (`backend/services/`)

17 service packages covering all business logic:

| Package | Responsibility |
|---|---|
| `auth` | JWT generation/validation, bcrypt password hashing |
| `user` | Profile CRUD, preferences |
| `platform` | Connector registry, platform adapter pattern |
| `analytics` | Streak calculation, topic/difficulty aggregation, heatmap |
| `portfolio` | Public portfolio generation, slug management, view tracking |
| `mentoring` | Mentor assignment, feedback, coding goals |
| `management` | Batch/department analytics, inactive student detection |
| `admin` | College/user CRUD, system-wide stats |
| `dashboard` | Student dashboard aggregation |
| `faculty` | Faculty-specific student views |
| `college` | College-level data access |
| `chat` | Chat message persistence and retrieval |
| `suggestions` | Rule-based recommender (fallback) |
| `intelligence` | 5 AI engines (see below) |
| `transformer` | Transformer architecture implemented from scratch |
| `recommender` | DL recommender model definition |
| `training` | Training pipeline, data loaders, loss functions |
| `inference` | `predict.py` — singleton engine loader (~70 ms inference) |

### Intelligence Service Engines

The `intelligence` package contains five engines:

| Engine | Purpose |
|---|---|
| `StudentIntelligenceEngine` | Unified employability score from coding + GitHub + academic data |
| `GitHubAnalyzer` | Repository analysis, contribution patterns, language breakdown |
| `PlacementMatchingEngine` | Matches student profiles against job descriptions |
| `GapAnalysisEngine` | Skill heatmaps, curriculum vs. industry gaps, department comparisons |
| `RAGChatbot` | Retrieval-augmented generation over student/placement data |

---

## Deep Learning Recommendation System

### Model Architecture

A self-implemented Transformer encoder trained from scratch on competitive programming data:

- **Architecture:** Transformer encoder with multi-head attention, positional encoding
- **Parameters:** 1.6 million
- **Weights:** 7.4 MB (`checkpoints/dl_recommender/`)
- **Problem bank:** 3,433 cached LeetCode problem embeddings
- **Training data:** 12,000 synthetic interactions
- **Inference latency:** ~70 ms
- **Fallback rate:** < 5%

### Recommendation Request Flow

```
GET /api/suggestions?use_dl=true&strategy=balanced&n=10
    │
    ├─ Load DL engine singleton (inference/predict.py)
    ├─ Build UserProfile from DB (solved problems, topics, difficulty spread)
    ├─ Filter candidate problems (exclude solved, match difficulty/topic)
    ├─ Score candidates with Transformer (~70 ms)
    ├─ Apply exploration strategy (balanced / exploit / explore)
    └─ Return { recommendations, source: "dl" }
    │
    └─ On any failure → SuggestionService (rule-based)
                      → Return { recommendations, source: "rule_based" }
```

### Online Learning Flow

```
POST /api/suggestions/feedback { problem_id, solved, helpful }
    │
    ├─ Persist to SuggestionFeedback table
    ├─ Build interaction sample
    ├─ One gradient step (OnlineLearner)
    ├─ Update model weights in memory
    └─ Next recommendation uses updated weights
```

---

## Database

### Migration History (12 migrations)

| # | Migration | Key Changes |
|---|---|---|
| 001 | Initial schema | users, profiles, platform_accounts, problem_stats, analytics |
| 002 | Submissions table | Per-problem submission records |
| 003 | Profile stats | Stats columns on profile |
| 004 | Mentoring system | mentor_assignments, mentor_feedback, coding_goals |
| 005 | Super admin | `super_admin` role, system admin flags |
| 006 | Peer discussions + submissions | discussions, discussion_replies, submissions |
| 007 | Platform account profile stats | Stats columns on platform_accounts |
| 008 | Suggestion feedback | suggestion_feedback table for online learning |
| 009 | Chat messages | chat_messages table |
| 010 | Faculty schema improvements | phone, employee_id, joining_date, specialization, is_first_login; college contact fields; mentor audit trail + unique constraint |
| 011 | Intelligence tables | intelligence_profiles, github_analyses, placement_matches |
| 012 | Resume and profile intelligence | resume_data, extended intelligence profile fields |

### Core Table Relationships

```
users ──1:1──► profiles
users ──1:N──► platform_accounts ──1:N──► problem_stats
users ──1:N──► platform_accounts ──1:N──► contest_stats
users ──1:1──► analytics
users ──1:N──► mentor_assignments (as mentor or mentee)
users ──1:N──► suggestion_feedback
users ──1:1──► intelligence_profiles
colleges ──1:N──► users
colleges ──1:N──► departments
```

---

## Background Workers (Celery)

- **Broker:** RabbitMQ
- **Result backend:** Redis
- **Task types:**
  - Platform sync (triggered on connect or manual sync request)
  - Analytics recalculation (triggered after sync)
  - Scheduled daily sync (Celery Beat)
  - Intelligence profile refresh

---

## Security

| Layer | Implementation |
|---|---|
| Authentication | JWT Bearer tokens, bcrypt password hashing |
| Authorization | Role-based access control (5 roles): student, faculty, dept_admin, management, super_admin |
| Input validation | Pydantic models on all request bodies |
| SQL injection | SQLAlchemy ORM — no raw queries |
| Headers | SecurityHeadersMiddleware on every response |
| CORS | Explicit origin allowlist |
| Request tracing | `X-Request-ID` on every request/response |
| Data isolation | College-scoped queries; students only see own data |

---

## Observability

| Concern | Implementation |
|---|---|
| Health check | `GET /health` → `{"status": "healthy", "version": "3.0.0"}` |
| Structured logging | JSON logs via `shared/logging_config.py` |
| Request logging | Every request/response logged with request ID |
| Metrics | Optional Prometheus endpoint at `/metrics` |
| API docs | Swagger UI at `/docs`, ReDoc at `/redoc` |

---

## Scalability Notes

- **API servers** are stateless — scale horizontally behind a load balancer
- **Celery workers** scale independently based on queue depth
- **DL engine** is loaded once per process (singleton); horizontal scale adds more singleton instances
- **Redis** used for caching analytics and portfolio data
- **PostgreSQL** supports read replicas for analytics-heavy queries
- **College-scoped data** enables future database sharding by tenant
