"""
Intelligence API Routes
Exposes all AI-powered intelligence features:
- Student unified profiles
- GitHub developer analysis
- Placement matching
- Gap analysis
- RAG chatbot

IMPORTANT: All /me routes MUST be declared before /{user_id} routes so FastAPI
doesn't try to parse the literal string "me" as an integer.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel

from shared.database import get_db
from shared.models import User
from gateway.routes.auth import get_current_user
from services.intelligence.student_profile import StudentIntelligenceEngine
from services.intelligence.github_analyzer import GitHubAnalyzer
from services.intelligence.placement_matcher import PlacementMatchingEngine
from services.intelligence.gap_analyzer import GapAnalysisEngine
from services.intelligence.rag_chatbot import RAGChatbot

router = APIRouter()


# ── Role guards ────────────────────────────────────────────────────────────────

def _require_staff(user: User) -> User:
    if user.role not in ["faculty", "dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Staff access required")
    return user


def _require_management(user: User) -> User:
    if user.role not in ["dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Management access required")
    return user


def _require_college(user: User) -> int:
    if not user.college_id:
        raise HTTPException(status_code=400, detail="User not associated with a college")
    return user.college_id


# ── Request schemas ────────────────────────────────────────────────────────────

class JDMatchRequest(BaseModel):
    job_description: str
    required_skills: Optional[List[str]] = None
    experience_level: str = "fresher"


class CandidateRankRequest(BaseModel):
    job_description: str
    required_skills: Optional[List[str]] = None
    batch_year: Optional[int] = None
    department: Optional[str] = None
    top_n: int = 20


class ChatbotQuery(BaseModel):
    query: str
    context: Optional[dict] = None


def _get_github_username(db: Session, user_id: int) -> str:
    """
    Resolve the GitHub username for a user.
    Priority:
      1. Connected PlatformAccount with platform_name='github'  (authoritative)
      2. Profile.github_username                                 (fallback)
    Raises 404 if neither is set.
    """
    from shared.models import PlatformAccount, Profile

    # 1. Connected platform account
    pa = db.query(PlatformAccount).filter(
        PlatformAccount.user_id == user_id,
        PlatformAccount.platform_name == "github",
    ).first()
    if pa and pa.platform_username:
        return pa.platform_username

    # 2. Profile fallback
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if profile and profile.github_username:
        return profile.github_username

    raise HTTPException(
        status_code=404,
        detail=(
            "No GitHub account connected. "
            "Go to Platforms → Connect GitHub to link your account."
        ),
    )


# ══════════════════════════════════════════════════════════════════════════════
# STUDENT INTELLIGENCE  — /me routes FIRST, then /{user_id}
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/student/me/profile", summary="My intelligence profile")
async def get_my_intelligence_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the current user's full intelligence profile."""
    return StudentIntelligenceEngine.get_unified_profile(db, current_user.id)


@router.get("/student/me/github", summary="My GitHub analysis")
async def get_my_github_analysis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Analyze the current user's connected GitHub account.
    Resolves username from PlatformAccount (platform_name='github') first,
    then falls back to Profile.github_username.
    """
    import os
    github_username = _get_github_username(db, current_user.id)
    token = os.getenv("GITHUB_TOKEN")
    analyzer = GitHubAnalyzer(token=token)
    try:
        return await analyzer.analyze_profile(github_username)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"GitHub API error: {e}")


# ── Placement: /me route before /{user_id} ────────────────────────────────────

@router.post("/placement/match/me", summary="Match myself to a job")
async def match_me_to_job(
    request: JDMatchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Match the current user against a job description."""
    return PlacementMatchingEngine.match_student_to_jd(
        db,
        current_user.id,
        request.job_description,
        request.required_skills,
        request.experience_level,
    )


# ── Parameterised student routes ───────────────────────────────────────────────

@router.get("/student/{user_id}/profile", summary="Student intelligence profile")
async def get_student_intelligence_profile(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get the unified intelligence profile for a student.
    Students can only view their own; staff can view any student in their college.
    """
    if current_user.role == "student" and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Cannot view other students' profiles")

    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Student not found")

    if current_user.role in ["faculty", "dept_admin", "management"]:
        if target.college_id != current_user.college_id:
            raise HTTPException(status_code=403, detail="Student not in your college")

    return StudentIntelligenceEngine.get_unified_profile(db, user_id)


@router.get("/student/{user_id}/github", summary="Student GitHub analysis")
async def get_student_github_analysis(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Analyze GitHub for a specific student.
    Resolves username from their connected PlatformAccount first,
    then falls back to Profile.github_username.
    """
    import os
    github_username = _get_github_username(db, user_id)
    token = os.getenv("GITHUB_TOKEN")
    analyzer = GitHubAnalyzer(token=token)
    try:
        return await analyzer.analyze_profile(github_username)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"GitHub API error: {e}")


@router.get("/batch/{batch_year}/intelligence", summary="Batch intelligence")
async def get_batch_intelligence(
    batch_year: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Aggregated intelligence scores for an entire batch."""
    _require_management(current_user)
    college_id = _require_college(current_user)
    return StudentIntelligenceEngine.get_batch_intelligence(db, college_id, batch_year)


# ══════════════════════════════════════════════════════════════════════════════
# GITHUB INTELLIGENCE
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/github/{username}/analyze", summary="Analyze any GitHub profile")
async def analyze_github_profile(
    username: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Analyze any GitHub username and return developer intelligence."""
    import os
    token = os.getenv("GITHUB_TOKEN")
    analyzer = GitHubAnalyzer(token=token)
    try:
        result = await analyzer.analyze_profile(username)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"GitHub API error: {e}")

    if result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


# ══════════════════════════════════════════════════════════════════════════════
# PLACEMENT MATCHING
# ══════════════════════════════════════════════════════════════════════════════

@router.post("/placement/match/{user_id}", summary="Match student to job")
async def match_student_to_job(
    user_id: int,
    request: JDMatchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Match a specific student against a job description."""
    if current_user.role == "student" and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Cannot match other students")

    result = PlacementMatchingEngine.match_student_to_jd(
        db,
        user_id,
        request.job_description,
        request.required_skills,
        request.experience_level,
    )
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/placement/rank-candidates", summary="Rank all candidates for a JD")
async def rank_candidates_for_job(
    request: CandidateRankRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Rank all students in the college against a job description."""
    _require_staff(current_user)
    college_id = _require_college(current_user)
    return PlacementMatchingEngine.rank_candidates(
        db,
        college_id,
        request.job_description,
        request.required_skills,
        request.batch_year,
        request.department,
        request.top_n,
    )


# ══════════════════════════════════════════════════════════════════════════════
# GAP ANALYSIS
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/gaps/skill-heatmap", summary="Skill coverage heatmap")
async def get_skill_heatmap(
    department: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _require_staff(current_user)
    college_id = _require_college(current_user)
    return GapAnalysisEngine.generate_skill_heatmap(db, college_id, department)


@router.get("/gaps/curriculum", summary="Curriculum vs industry gap")
async def get_curriculum_gaps(
    target_industry: str = Query("product_companies"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _require_management(current_user)
    college_id = _require_college(current_user)
    return GapAnalysisEngine.identify_curriculum_gaps(db, college_id, target_industry)


@router.get("/gaps/department-comparison", summary="Department comparison")
async def get_department_comparison(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _require_management(current_user)
    college_id = _require_college(current_user)
    return GapAnalysisEngine.get_department_comparison(db, college_id)


@router.get("/gaps/employability-trends", summary="Employability trends over time")
async def get_employability_trends(
    months: int = Query(6, ge=1, le=24),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _require_management(current_user)
    college_id = _require_college(current_user)
    return GapAnalysisEngine.get_employability_trends(db, college_id, months)


@router.get("/gaps/training-recommendations", summary="AI training recommendations")
async def get_training_recommendations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _require_management(current_user)
    college_id = _require_college(current_user)
    return GapAnalysisEngine.get_training_recommendations(db, college_id)


# ══════════════════════════════════════════════════════════════════════════════
# RAG CHATBOT
# ══════════════════════════════════════════════════════════════════════════════

_chatbot = RAGChatbot()


@router.post("/chatbot/query", summary="Natural language analytics query")
async def chatbot_query(
    request: ChatbotQuery,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Ask the AI chatbot anything about students, departments, or placement."""
    if not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    return _chatbot.query(db, request.query, current_user, request.context)


@router.get("/chatbot/suggestions", summary="Suggested chatbot queries")
async def get_chatbot_suggestions(
    current_user: User = Depends(get_current_user),
):
    """Return role-appropriate suggested queries for the chatbot."""
    suggestions_by_role = {
        "management": [
            "Show top 10 placement-ready students",
            "Generate department performance report",
            "Why are placements weak?",
            "Show curriculum gaps for product companies",
            "Find students skilled in Python",
            "Which students are suitable for startups?",
            "Show inactive students for 14 days",
            "College overview",
        ],
        "dept_admin": [
            "Show department performance",
            "Find students skilled in core skills",
            "Show inactive students",
            "Top performers in my department",
        ],
        "faculty": [
            "Show my students placement readiness",
            "Find students who need help",
            "Show skill gaps in my class",
        ],
        "super_admin": [
            "Show top 10 placement-ready students",
            "Generate department performance report",
            "Show curriculum gaps",
            "College overview",
        ],
    }
    return {
        "suggestions": suggestions_by_role.get(
            current_user.role, suggestions_by_role["faculty"]
        )
    }


# ══════════════════════════════════════════════════════════════════════════════
# LLM PROFILE ANALYSIS — analyze student with GitHub + DSA + LLM
# ══════════════════════════════════════════════════════════════════════════════

@router.post("/student/me/analyze-with-llm", summary="Analyze my profile with LLM")
async def analyze_my_profile_with_llm(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Use LLM to analyze the current user's profile combining:
    - DSA performance (Analytics)
    - GitHub projects (PlatformAccount + GitHubAnalysis cache)
    - Stored resume text (Profile.resume_text)
    Saves result to Profile AI fields and returns the analysis.
    """
    return await _run_llm_profile_analysis(db, current_user.id)


@router.post("/student/{user_id}/analyze-with-llm", summary="Analyze student with LLM")
async def analyze_student_with_llm(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Analyze a specific student's profile with LLM (staff only)."""
    if current_user.role not in ["faculty", "dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Staff access required")
    return await _run_llm_profile_analysis(db, user_id)


@router.get("/student/me/ai-profile", summary="Get my AI profile analysis")
async def get_my_ai_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the stored LLM analysis from the Profile table."""
    from shared.models import Profile
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    return {
        "ai_profile_summary": getattr(profile, "ai_profile_summary", None),
        "ai_strengths": getattr(profile, "ai_strengths", None),
        "ai_suitable_roles": getattr(profile, "ai_suitable_roles", None),
        "ai_predicted_package": getattr(profile, "ai_predicted_package", None),
        "ai_readiness_verdict": getattr(profile, "ai_readiness_verdict", None),
        "ai_analyzed_at": getattr(profile, "ai_analyzed_at", None),
        "has_analysis": bool(getattr(profile, "ai_profile_summary", None)),
    }


async def _run_llm_profile_analysis(db: Session, user_id: int) -> dict:
    """Shared implementation for LLM profile analysis."""
    import os
    from datetime import datetime
    from shared.models import Analytics, PlatformAccount, Profile, GitHubAnalysis
    from services.intelligence.llm_service import analyze_student_profile_with_llm

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    analytics = db.query(Analytics).filter(Analytics.user_id == user_id).first()
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()

    # Build student_data dict for LLM
    student_data = {
        "full_name": user.full_name,
        "department": user.department,
        "batch_year": user.batch_year,
        "analytics": {
            "total_problems_solved": analytics.total_problems_solved if analytics else 0,
            "easy_solved": analytics.easy_solved if analytics else 0,
            "medium_solved": analytics.medium_solved if analytics else 0,
            "hard_solved": analytics.hard_solved if analytics else 0,
            "current_streak": analytics.current_streak if analytics else 0,
            "longest_streak": analytics.longest_streak if analytics else 0,
            "topic_distribution": analytics.topic_distribution if analytics else {},
            "platform_distribution": analytics.platform_distribution if analytics else {},
        },
        "scores": {},
    }

    # Compute scores
    from services.intelligence.student_profile import StudentIntelligenceEngine
    platform_accounts = db.query(PlatformAccount).filter(
        PlatformAccount.user_id == user_id
    ).all()
    emp = StudentIntelligenceEngine.compute_employability_score(
        db, user_id, analytics, platform_accounts
    )
    pr = StudentIntelligenceEngine.compute_placement_readiness(db, user_id, analytics)
    student_data["scores"] = {
        "employability_score": emp["score"],
        "placement_readiness_score": pr["score"],
    }

    # Get GitHub data from cache
    github_data = None
    cached_gh = db.query(GitHubAnalysis).filter(
        GitHubAnalysis.user_id == user_id
    ).order_by(GitHubAnalysis.analyzed_at.desc()).first()
    if cached_gh and cached_gh.analysis_data:
        github_data = cached_gh.analysis_data
    else:
        # Try live fetch if GitHub connected
        github_pa = db.query(PlatformAccount).filter(
            PlatformAccount.user_id == user_id,
            PlatformAccount.platform_name == "github",
        ).first()
        if github_pa:
            try:
                token = os.getenv("GITHUB_TOKEN")
                analyzer = GitHubAnalyzer(token=token)
                github_data = await analyzer.analyze_profile(github_pa.platform_username)
            except Exception:
                pass

    # Resume text
    resume_text = getattr(profile, "resume_text", None) if profile else None

    # Run LLM analysis
    analysis = analyze_student_profile_with_llm(student_data, github_data, resume_text)

    # Persist to Profile
    if profile:
        try:
            profile.ai_profile_summary = analysis.get("overall_assessment")
            profile.ai_strengths = analysis.get("strengths")
            profile.ai_suitable_roles = analysis.get("suitable_roles")
            profile.ai_predicted_package = analysis.get("predicted_package_range")
            profile.ai_readiness_verdict = analysis.get("readiness_verdict")
            profile.ai_analyzed_at = datetime.utcnow()
            db.commit()
        except Exception:
            db.rollback()  # columns may not exist yet if migration not run

    return {
        "user_id": user_id,
        "username": user.username,
        "analysis": analysis,
        "github_analyzed": github_data is not None,
        "resume_analyzed": bool(resume_text),
    }
