# TechFootPrint — Institutional Intelligence Platform

An AI-powered multi-tenant SaaS platform for engineering colleges. TechFootPrint transforms students' competitive programming, GitHub, and academic activity into employability intelligence — surfacing placement readiness scores, curriculum gap analysis, and management-level decision analytics across four user roles.

---

## ✨ Features

### For Students
- 🔗 **Multi-Platform Tracking** — Connect LeetCode, Codeforces, CodeChef, HackerRank, GeeksforGeeks, and GitHub
- 🤖 **AI-Powered Suggestions** — Transformer-based deep learning recommender (1.6M parameters) with rule-based fallback
- 📊 **Analytics Dashboard** — Problems solved, difficulty distribution, coding streaks, topic breakdown, activity heatmap
- 🧠 **Intelligence Profile** — Unified employability score combining coding activity, GitHub analysis, and academic metrics
- 🎯 **Placement Matcher** — Match against job descriptions with skill-gap breakdown
- 🌐 **Public Portfolio** — Shareable developer profile at `/portfolio/:slug`
- 💬 **Peer Discussions** — Community Q&A and code discussions
- 🗃️ **Submissions Tracker** — Per-problem submission history with code and runtime
- 💡 **GitHub Intelligence** — Repository analysis, contribution patterns, language breakdown

### For Faculty
- 👥 **Student Management** — View and manage assigned students' progress
- 📋 **Mentoring System** — Assign mentors, write feedback, set coding goals
- 🏫 **College Overview** — Department-level activity summary

### For Management / Department Admins
- 📈 **Management Dashboard** — College-wide analytics, batch comparisons, inactive student alerts
- 🔍 **Gap Analysis** — Skill heatmaps, curriculum vs. industry gap, department comparisons, employability trends
- 🤖 **RAG Chatbot** — Natural language queries over student and placement data
- 📊 **Placement Readiness** — Batch-level placement readiness scores

### For Super Admins
- 🏛️ **College Management** — Create and manage institutions with subscription tiers
- 👤 **User Management** — Create users across all roles (student, faculty, dept_admin, management)
- 📊 **System-Wide Stats** — Platform-wide usage metrics

> **Note:** Self-registration is disabled. All user accounts are created by super admins or faculty.

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite (JSX), Zustand, TanStack Query v5, React Router v6, Recharts |
| Backend | FastAPI 3.0, Python 3.11+, SQLAlchemy ORM |
| Database | PostgreSQL 15 |
| Cache / Queue | Redis 7 + RabbitMQ (Celery workers) |
| AI / ML | PyTorch — custom Transformer (1.6M params, 7.4 MB) |
| Containerization | Docker + Docker Compose |
| CI/CD | GitHub Actions |

---

## 🚀 Quick Start

### Prerequisites

- Docker Desktop (8 GB+ RAM)
- Ports 3000, 8000, 5432, 6379, 5672 free

### Run with Docker Compose

```bash
git clone <repository-url>
cd TechFootPrint

cp backend/.env.example backend/.env
# Edit backend/.env with your secrets

docker-compose up -d
docker-compose exec backend alembic upgrade head
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Interactive API Docs | http://localhost:8000/docs |
| RabbitMQ Management | http://localhost:15672 |

### Local Development (no Docker)

```bash
# Backend
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
uvicorn gateway.main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

### Create the first super admin

```bash
cd backend
python create_super_admin.py
```

---

## 📁 Project Structure

```
TechFootPrint/
├── backend/
│   ├── gateway/
│   │   ├── main.py              # FastAPI app factory, middleware, router registration
│   │   └── routes/              # 16 route modules
│   ├── services/                # Business logic (17 packages)
│   │   ├── auth/
│   │   ├── user/
│   │   ├── platform/
│   │   ├── analytics/
│   │   ├── portfolio/
│   │   ├── mentoring/
│   │   ├── management/
│   │   ├── suggestions/         # Rule-based recommender
│   │   ├── intelligence/        # StudentIntelligenceEngine, GitHubAnalyzer,
│   │   │                        # PlacementMatchingEngine, GapAnalysisEngine, RAGChatbot
│   │   ├── transformer/         # Transformer architecture (from scratch)
│   │   ├── recommender/         # DL recommender model
│   │   ├── training/            # Training pipeline
│   │   └── inference/           # predict.py — singleton engine loader
│   ├── checkpoints/
│   │   └── dl_recommender/      # Trained weights (7.4 MB, 1.6M params)
│   ├── alembic/versions/        # 12 database migrations
│   ├── shared/                  # Config, models, middleware, logging
│   └── workers/                 # Celery task definitions
├── frontend/
│   └── src/
│       ├── pages/               # 27 page components
│       ├── components/          # Shared UI components
│       ├── services/            # API client modules
│       ├── stores/              # Zustand stores (auth, theme)
│       ├── hooks/               # Custom React hooks
│       └── layouts/             # DashboardLayout, AuthLayout
├── .github/workflows/ci-cd.yml
└── docker-compose.yml
```

---

## 👤 User Roles & Access

| Role | Home Route | Capabilities |
|---|---|---|
| `student` | `/dashboard` | Platforms, analytics, suggestions, intelligence, discussions, portfolio |
| `faculty` | `/faculty` | Student management, mentoring, my-college view |
| `dept_admin` | `/management` | All faculty + management features |
| `management` | `/management` | Gap analysis, chatbot, placement readiness, batch analytics |
| `super_admin` | `/admin` | All features + college/user creation, system-wide stats |

---

## 📖 Documentation

| Document | Description |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design, service map, data flow, database schema |
| [API_DOCUMENTATION.md](API_DOCUMENTATION.md) | Full REST API reference for all 16 route groups |
| [backend/DL_RECOMMENDER_GUIDE.md](backend/DL_RECOMMENDER_GUIDE.md) | Deep learning recommendation system — technical guide |
| [backend/QUICKSTART_DL.md](backend/QUICKSTART_DL.md) | 5-minute DL system quick start |
| [backend/INTEGRATION_GUIDE.md](backend/INTEGRATION_GUIDE.md) | API integration guide for the suggestions system |
| [SYSTEM_INTEGRATION_COMPLETE.md](SYSTEM_INTEGRATION_COMPLETE.md) | DL integration status and endpoint reference |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Production deployment instructions |

---

## 🔌 Supported Platforms

| Platform | Data Collected |
|---|---|
| LeetCode | Problems solved, difficulty breakdown, contest history, recent submissions |
| Codeforces | Rating, problem submissions, contest participation |
| CodeChef | Rating, solved problems, contest history |
| HackerRank | Domain scores, recent challenges, contest participation |
| GeeksforGeeks | Problem count by difficulty, basic activity |
| GitHub | Repositories, contribution graph, language stats, activity patterns |

---

## 🔐 Security

- JWT token authentication (Bearer)
- Bcrypt password hashing
- Role-based access control (RBAC) with 5 roles
- SQLAlchemy ORM — SQL injection prevention
- Pydantic input validation
- CORS configuration (localhost:3000, localhost:5173)
- Security headers middleware (`X-Content-Type-Options`, `X-Frame-Options`, etc.)
- Request ID tracing (`X-Request-ID` header)

---

## 📝 License

MIT License
