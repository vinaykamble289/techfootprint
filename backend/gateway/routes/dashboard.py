from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import and_
from shared.database import get_db
from gateway.routes.auth import get_current_user
from shared.models import User, MentorAssignment
from services.analytics.enhanced_service import EnhancedAnalyticsService
from services.activity.service import ActivityService
from services.submissions.service import SubmissionService
from services.discussion.service import DiscussionService

router = APIRouter()

# Student Dashboard Endpoints
@router.get("/student/overview")
def get_student_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get comprehensive student dashboard data"""
    if current_user.role not in ["student", "faculty", "dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    data = EnhancedAnalyticsService.get_student_dashboard_data(db, current_user.id)
    return data

@router.get("/student/activity")
def get_student_activity(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get student activity history"""
    activities = ActivityService.get_user_activity(db, current_user.id, days=days)
    return {
        "activities": [
            {
                "id": a.id,
                "type": a.activity_type,
                "platform": a.platform,
                "data": a.activity_data,
                "date": a.activity_date
            } for a in activities
        ]
    }

@router.get("/student/heatmap")
def get_student_heatmap(
    days: int = 365,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get activity heatmap data"""
    heatmap = ActivityService.get_activity_heatmap(db, current_user.id, days=days)
    return {"heatmap": heatmap}

@router.get("/student/streak")
def get_student_streak(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get streak information"""
    streak = ActivityService.get_streak_data(db, current_user.id)
    return streak

# Faculty Dashboard Endpoints
@router.get("/faculty/overview")
def get_faculty_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get comprehensive faculty dashboard data"""
    if current_user.role not in ["faculty", "dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Faculty access required")
    
    data = EnhancedAnalyticsService.get_faculty_dashboard_data(db, current_user.id)
    return data

@router.get("/faculty/student/{student_id}")
def get_student_details(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get detailed view of a specific student"""
    if current_user.role not in ["faculty", "dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Faculty access required")
    
    # Verify faculty has access to this student
    if current_user.role == "faculty":
        assignment = db.query(MentorAssignment).filter(
            and_(
                MentorAssignment.mentor_id == current_user.id,
                MentorAssignment.student_id == student_id,
                MentorAssignment.is_active == True
            )
        ).first()
        
        if not assignment:
            raise HTTPException(status_code=403, detail="Not assigned to this student")
    
    data = EnhancedAnalyticsService.get_student_dashboard_data(db, student_id)
    return data

# Management Dashboard Endpoints
@router.get("/management/overview")
def get_management_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get comprehensive management dashboard data"""
    if current_user.role not in ["dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Management access required")
    
    if not current_user.college_id and current_user.role != "super_admin":
        raise HTTPException(status_code=400, detail="User not associated with a college")
    
    data = EnhancedAnalyticsService.get_management_dashboard_data(db, current_user.college_id)
    return data

@router.get("/management/batch/{batch_year}")
def get_batch_details(
    batch_year: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get detailed batch analytics"""
    if current_user.role not in ["dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Management access required")
    
    from services.management.service import ManagementService
    data = ManagementService.get_batch_analytics(db, current_user.college_id, batch_year)
    return data

@router.get("/management/department/{department}")
def get_department_details(
    department: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get detailed department analytics"""
    if current_user.role not in ["dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Management access required")
    
    from services.management.service import ManagementService
    data = ManagementService.get_department_analytics(db, current_user.college_id, department)
    return data

# Activity Logging Endpoint
@router.post("/activity/log")
def log_activity(
    activity_type: str,
    platform: str = None,
    activity_data: dict = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Log user activity"""
    activity = ActivityService.log_activity(
        db, 
        current_user.id, 
        activity_type, 
        platform, 
        activity_data
    )
    return {"success": True, "activity_id": activity.id}


# Enhanced Student Dashboard Endpoints
@router.get("/student/submissions/overview")
def get_student_submissions_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get student submissions overview"""
    stats = SubmissionService.get_submission_stats(db, current_user.id, days=30)
    platform_summary = SubmissionService.get_platform_summary(db, current_user.id)
    
    return {
        "stats": stats,
        "platform_summary": platform_summary
    }

@router.get("/student/discussions/overview")
def get_student_discussions_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get student discussions overview"""
    my_discussions = DiscussionService.get_discussions(
        db,
        user_id=current_user.id,
        limit=5,
        sort_by="recent"
    )
    
    recent_discussions = DiscussionService.get_discussions(
        db,
        limit=10,
        sort_by="recent"
    )
    
    popular_discussions = DiscussionService.get_discussions(
        db,
        limit=5,
        sort_by="popular"
    )
    
    return {
        "my_discussions": my_discussions,
        "recent_discussions": recent_discussions,
        "popular_discussions": popular_discussions
    }


# BI KPI Endpoints
@router.get("/kpi/college")
def get_college_kpis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get college-level KPI metrics for BI dashboard"""
    if current_user.role not in ["dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Management access required")

    from sqlalchemy import func, distinct
    from shared.models import Analytics, PlatformAccount, ProblemStats
    from datetime import datetime, timedelta

    college_id = current_user.college_id

    # All student IDs for this college in one query
    student_ids = [
        u.id for u in db.query(User.id).filter(
            User.role == "student",
            User.college_id == college_id
        ).all()
    ]
    total_students = len(student_ids)

    if not student_ids:
        return {
            "total_students": 0,
            "active_7d": 0,
            "engagement_rate": 0,
            "total_problems_solved": 0,
            "avg_problems_per_student": 0,
            "avg_streak": 0,
            "platform_connections": 0,
            "placement_readiness": {"ready": 0, "moderate": 0, "needs_work": 0, "ready_pct": 0},
            "batch_kpis": []
        }

    # Analytics in one query
    analytics_rows = db.query(Analytics).filter(
        Analytics.user_id.in_(student_ids)
    ).all()

    # Active students (last 7 days) via Analytics.last_calculated
    active_7d = db.query(func.count(Analytics.id)).filter(
        Analytics.user_id.in_(student_ids),
        Analytics.last_calculated_at >= datetime.utcnow() - timedelta(days=7)
    ).scalar() or 0

    total_problems = sum(a.total_problems_solved or 0 for a in analytics_rows)
    avg_problems = round(total_problems / max(len(analytics_rows), 1), 1)
    avg_streak = round(sum(a.current_streak or 0 for a in analytics_rows) / max(len(analytics_rows), 1), 1)

    # Platform connections
    platform_count = db.query(func.count(PlatformAccount.id)).filter(
        PlatformAccount.user_id.in_(student_ids)
    ).scalar() or 0

    # Placement readiness
    ready = sum(1 for a in analytics_rows if (a.total_problems_solved or 0) >= 150)
    moderate = sum(1 for a in analytics_rows if 50 <= (a.total_problems_solved or 0) < 150)
    needs_work = sum(1 for a in analytics_rows if (a.total_problems_solved or 0) < 50)

    # Batch KPIs — single query grouped by batch_year
    batch_rows = db.query(
        User.batch_year,
        func.count(User.id).label("student_count"),
    ).filter(
        User.role == "student",
        User.college_id == college_id,
        User.batch_year.isnot(None)
    ).group_by(User.batch_year).all()

    # Build analytics lookup by user_id
    analytics_by_user = {a.user_id: a for a in analytics_rows}

    # Batch analytics lookup
    batch_user_map: dict = {}
    for u in db.query(User.id, User.batch_year).filter(
        User.role == "student",
        User.college_id == college_id,
        User.batch_year.isnot(None)
    ).all():
        batch_user_map.setdefault(u.batch_year, []).append(u.id)

    batch_kpis = []
    for row in batch_rows:
        if not row.batch_year:
            continue
        b_ids = batch_user_map.get(row.batch_year, [])
        b_analytics = [analytics_by_user[uid] for uid in b_ids if uid in analytics_by_user]
        b_total = sum(a.total_problems_solved or 0 for a in b_analytics)
        b_ready = sum(1 for a in b_analytics if (a.total_problems_solved or 0) >= 150)
        batch_kpis.append({
            "batch_year": row.batch_year,
            "student_count": row.student_count,
            "avg_problems": round(b_total / max(len(b_analytics), 1), 1),
            "ready_count": b_ready
        })

    return {
        "total_students": total_students,
        "active_7d": active_7d,
        "engagement_rate": round(active_7d / max(total_students, 1) * 100, 1),
        "total_problems_solved": total_problems,
        "avg_problems_per_student": avg_problems,
        "avg_streak": avg_streak,
        "platform_connections": platform_count,
        "placement_readiness": {
            "ready": ready,
            "moderate": moderate,
            "needs_work": needs_work,
            "ready_pct": round(ready / max(len(analytics_rows), 1) * 100, 1)
        },
        "batch_kpis": sorted(batch_kpis, key=lambda x: x["batch_year"], reverse=True)
    }


# ══════════════════════════════════════════════════════════════════════════════
# MANAGEMENT ANALYTICS REPORTS — comprehensive KPIs for college management
# ══════════════════════════════════════════════════════════════════════════════

def _mgmt_guard(current_user: User, db: Session):
    """Shared guard + college_id resolver for management routes."""
    if current_user.role not in ["dept_admin", "management", "super_admin"]:
        raise HTTPException(status_code=403, detail="Management access required")
    if not current_user.college_id and current_user.role != "super_admin":
        raise HTTPException(status_code=400, detail="User not associated with a college")
    return current_user.college_id


@router.get("/management/scoreboard")
def get_management_scoreboard(
    limit: int = 20,
    department: str = None,
    batch_year: int = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Ranked scoreboard of all students by DSA performance."""
    from shared.models import Analytics, PlatformAccount
    from sqlalchemy import and_

    college_id = _mgmt_guard(current_user, db)

    filters = [User.college_id == college_id, User.role == "student", User.is_active == True]
    if department:
        filters.append(User.department == department)
    if batch_year:
        filters.append(User.batch_year == batch_year)

    students = db.query(User).filter(and_(*filters)).all()
    student_ids = [s.id for s in students]

    analytics_map = {
        a.user_id: a
        for a in db.query(Analytics).filter(Analytics.user_id.in_(student_ids)).all()
    }

    rows = []
    for s in students:
        a = analytics_map.get(s.id)
        total = a.total_problems_solved if a else 0
        hard = a.hard_solved if a else 0
        streak = a.current_streak if a else 0

        if total >= 300:
            status = "Excellent"
        elif total >= 150:
            status = "Ready"
        elif total >= 50:
            status = "Moderate"
        else:
            status = "Needs Work"

        rows.append({
            "user_id": s.id,
            "username": s.username,
            "full_name": s.full_name,
            "department": s.department,
            "batch_year": s.batch_year,
            "total_problems": total,
            "hard_solved": hard,
            "medium_solved": a.medium_solved if a else 0,
            "easy_solved": a.easy_solved if a else 0,
            "current_streak": streak,
            "longest_streak": a.longest_streak if a else 0,
            "status": status,
        })

    rows.sort(key=lambda x: (-x["total_problems"], -x["hard_solved"]))
    for i, r in enumerate(rows, 1):
        r["rank"] = i

    return {
        "total": len(rows),
        "scoreboard": rows[:limit],
        "filters": {"department": department, "batch_year": batch_year},
    }


@router.get("/management/risk-report")
def get_risk_report(
    inactive_days: int = 14,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Students at risk: inactive AND low problem count."""
    from shared.models import Analytics, MentorAssignment
    from sqlalchemy import and_
    from datetime import datetime, timedelta

    college_id = _mgmt_guard(current_user, db)
    cutoff = datetime.utcnow() - timedelta(days=inactive_days)

    students = db.query(User).filter(
        User.college_id == college_id, User.role == "student", User.is_active == True
    ).all()
    student_ids = [s.id for s in students]

    analytics_map = {
        a.user_id: a
        for a in db.query(Analytics).filter(Analytics.user_id.in_(student_ids)).all()
    }
    mentor_map = {
        m.student_id: True
        for m in db.query(MentorAssignment).filter(
            MentorAssignment.student_id.in_(student_ids),
            MentorAssignment.is_active == True,
        ).all()
    }

    at_risk = []
    for s in students:
        a = analytics_map.get(s.id)
        total = a.total_problems_solved if a else 0
        last_active = a.last_calculated_at if a else None
        days_inactive = (datetime.utcnow() - last_active).days if last_active else 999

        is_inactive = not last_active or last_active < cutoff
        is_low_problems = total < 100

        if not (is_inactive or is_low_problems):
            continue

        if is_inactive and is_low_problems:
            risk_level = "high"
        elif is_inactive or (is_low_problems and total < 30):
            risk_level = "medium"
        else:
            risk_level = "low"

        at_risk.append({
            "user_id": s.id,
            "username": s.username,
            "full_name": s.full_name,
            "department": s.department,
            "batch_year": s.batch_year,
            "total_problems": total,
            "days_inactive": days_inactive,
            "risk_level": risk_level,
            "mentor_assigned": mentor_map.get(s.id, False),
            "last_active": last_active.isoformat() if last_active else None,
        })

    at_risk.sort(key=lambda x: ({"high": 0, "medium": 1, "low": 2}[x["risk_level"]], -x["days_inactive"]))

    high = sum(1 for r in at_risk if r["risk_level"] == "high")
    medium = sum(1 for r in at_risk if r["risk_level"] == "medium")

    return {
        "total_at_risk": len(at_risk),
        "high_risk": high,
        "medium_risk": medium,
        "low_risk": len(at_risk) - high - medium,
        "students": at_risk,
        "criteria": f"Inactive >{inactive_days} days OR <100 problems solved",
    }


@router.get("/management/contest-report")
def get_contest_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Contest participation and performance analytics."""
    from shared.models import Analytics, PlatformAccount, ContestStats
    from sqlalchemy import and_, func

    college_id = _mgmt_guard(current_user, db)

    student_ids = [
        u.id for u in db.query(User.id).filter(
            User.college_id == college_id, User.role == "student"
        ).all()
    ]

    pa_ids = [
        pa.id for pa in db.query(PlatformAccount.id).filter(
            PlatformAccount.user_id.in_(student_ids)
        ).all()
    ]

    contests = db.query(ContestStats).filter(
        ContestStats.platform_account_id.in_(pa_ids)
    ).all()

    # Map pa_id → user_id
    pa_user_map = {
        pa.id: pa.user_id
        for pa in db.query(PlatformAccount).filter(
            PlatformAccount.id.in_(pa_ids)
        ).all()
    }
    user_map = {u.id: u for u in db.query(User).filter(User.id.in_(student_ids)).all()}

    # Per-student aggregation
    student_contest: dict = {}
    for c in contests:
        uid = pa_user_map.get(c.platform_account_id)
        if not uid:
            continue
        if uid not in student_contest:
            student_contest[uid] = {"count": 0, "max_rating": 0, "ratings": []}
        student_contest[uid]["count"] += 1
        if c.rating:
            student_contest[uid]["ratings"].append(c.rating)
            student_contest[uid]["max_rating"] = max(student_contest[uid]["max_rating"], c.rating)

    participated = len(student_contest)
    all_ratings = [r for v in student_contest.values() for r in v["ratings"]]
    avg_rating = round(sum(all_ratings) / len(all_ratings), 1) if all_ratings else 0

    # Top performers
    top = sorted(
        [
            {
                "user_id": uid,
                "username": user_map[uid].username if uid in user_map else "",
                "full_name": user_map[uid].full_name if uid in user_map else "",
                "department": user_map[uid].department if uid in user_map else "",
                "contests_count": v["count"],
                "max_rating": v["max_rating"],
                "avg_rating": round(sum(v["ratings"]) / len(v["ratings"]), 1) if v["ratings"] else 0,
            }
            for uid, v in student_contest.items()
            if uid in user_map
        ],
        key=lambda x: -x["max_rating"],
    )[:10]

    # By department
    dept_contest: dict = {}
    for uid, v in student_contest.items():
        if uid not in user_map:
            continue
        dept = user_map[uid].department or "Unknown"
        if dept not in dept_contest:
            dept_contest[dept] = {"participants": 0, "total_contests": 0}
        dept_contest[dept]["participants"] += 1
        dept_contest[dept]["total_contests"] += v["count"]

    return {
        "total_students": len(student_ids),
        "students_participated": participated,
        "participation_rate": round(participated / max(len(student_ids), 1) * 100, 1),
        "total_contest_entries": len(contests),
        "avg_rating": avg_rating,
        "max_rating": max(all_ratings) if all_ratings else 0,
        "top_performers": top,
        "by_department": [
            {"department": d, **v} for d, v in dept_contest.items()
        ],
    }


@router.get("/management/github-report")
def get_github_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """GitHub adoption and activity report."""
    from shared.models import PlatformAccount, GitHubAnalysis
    from sqlalchemy import and_

    college_id = _mgmt_guard(current_user, db)

    students = db.query(User).filter(
        User.college_id == college_id, User.role == "student", User.is_active == True
    ).all()
    student_ids = [s.id for s in students]
    total = len(student_ids)

    github_accounts = db.query(PlatformAccount).filter(
        PlatformAccount.user_id.in_(student_ids),
        PlatformAccount.platform_name == "github",
    ).all()
    github_user_ids = {pa.user_id for pa in github_accounts}

    # Cached analyses
    analyses = {
        ga.user_id: ga
        for ga in db.query(GitHubAnalysis).filter(
            GitHubAnalysis.user_id.in_(list(github_user_ids))
        ).all()
    }

    user_map = {s.id: s for s in students}

    # By department
    dept_github: dict = {}
    for s in students:
        dept = s.department or "Unknown"
        if dept not in dept_github:
            dept_github[dept] = {"total": 0, "with_github": 0}
        dept_github[dept]["total"] += 1
        if s.id in github_user_ids:
            dept_github[dept]["with_github"] += 1

    # Top GitHub students (by maturity score from cached analysis)
    top_github = sorted(
        [
            {
                "user_id": uid,
                "username": user_map[uid].username if uid in user_map else "",
                "full_name": user_map[uid].full_name if uid in user_map else "",
                "department": user_map[uid].department if uid in user_map else "",
                "github_username": next(
                    (pa.platform_username for pa in github_accounts if pa.user_id == uid), ""
                ),
                "maturity_score": analyses[uid].developer_maturity_score if uid in analyses else 0,
                "tech_stack": analyses[uid].tech_stack if uid in analyses else [],
            }
            for uid in github_user_ids
            if uid in user_map
        ],
        key=lambda x: -(x["maturity_score"] or 0),
    )[:10]

    return {
        "total_students": total,
        "with_github": len(github_user_ids),
        "without_github": total - len(github_user_ids),
        "adoption_rate": round(len(github_user_ids) / max(total, 1) * 100, 1),
        "analyzed_count": len(analyses),
        "by_department": [
            {
                "department": d,
                "total": v["total"],
                "with_github": v["with_github"],
                "adoption_pct": round(v["with_github"] / max(v["total"], 1) * 100, 1),
            }
            for d, v in dept_github.items()
        ],
        "top_github_students": top_github,
    }


@router.get("/management/monthly-progress")
def get_monthly_progress(
    months: int = 6,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Month-by-month activity trends."""
    from shared.models import Analytics, PlatformAccount, ProblemStats
    from sqlalchemy import func, and_
    from datetime import datetime, timedelta

    college_id = _mgmt_guard(current_user, db)

    student_ids = [
        u.id for u in db.query(User.id).filter(
            User.college_id == college_id, User.role == "student"
        ).all()
    ]

    pa_ids = [
        pa.id for pa in db.query(PlatformAccount.id).filter(
            PlatformAccount.user_id.in_(student_ids)
        ).all()
    ]

    cutoff = datetime.utcnow() - timedelta(days=months * 31)

    rows = db.query(
        func.date_trunc("month", ProblemStats.solved_at).label("month"),
        func.count(ProblemStats.id).label("problems"),
        func.count(func.distinct(PlatformAccount.user_id)).label("active_students"),
    ).join(
        PlatformAccount, ProblemStats.platform_account_id == PlatformAccount.id
    ).filter(
        PlatformAccount.user_id.in_(student_ids),
        ProblemStats.solved_at >= cutoff,
        ProblemStats.is_solved == True,
    ).group_by("month").order_by("month").all()

    trend = [
        {
            "month": row.month.strftime("%b %Y") if row.month else "Unknown",
            "problems_solved": row.problems,
            "active_students": row.active_students,
            "avg_per_student": round(row.problems / max(row.active_students, 1), 1),
        }
        for row in rows
    ]

    return {"trend": trend, "months": months, "total_students": len(student_ids)}


@router.get("/management/skill-matrix")
def get_skill_matrix(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Skill coverage matrix by department."""
    from shared.models import Analytics
    from sqlalchemy import and_

    college_id = _mgmt_guard(current_user, db)

    students = db.query(User).filter(
        User.college_id == college_id, User.role == "student", User.is_active == True
    ).all()
    student_ids = [s.id for s in students]

    analytics_map = {
        a.user_id: a
        for a in db.query(Analytics).filter(Analytics.user_id.in_(student_ids)).all()
    }

    # Aggregate by department
    dept_data: dict = {}
    for s in students:
        dept = s.department or "Unknown"
        a = analytics_map.get(s.id)
        if not a or not a.topic_distribution:
            continue
        if dept not in dept_data:
            dept_data[dept] = {"students": 0, "topics": {}}
        dept_data[dept]["students"] += 1
        for topic, count in a.topic_distribution.items():
            if count >= 2:
                dept_data[dept]["topics"][topic] = dept_data[dept]["topics"].get(topic, 0) + 1

    # Build matrix: dept → top skills with coverage %
    matrix = {}
    for dept, data in dept_data.items():
        n = max(data["students"], 1)
        top_skills = sorted(data["topics"].items(), key=lambda x: -x[1])[:8]
        matrix[dept] = {
            "student_count": data["students"],
            "skills": [
                {"skill": skill, "coverage_pct": round(count / n * 100, 1)}
                for skill, count in top_skills
            ],
        }

    return {"matrix": matrix, "departments": list(matrix.keys())}


@router.get("/management/placement-forecast")
def get_placement_forecast(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Predict placement readiness trajectory."""
    from shared.models import Analytics, ProblemStats, PlatformAccount
    from sqlalchemy import func, and_
    from datetime import datetime, timedelta

    college_id = _mgmt_guard(current_user, db)

    student_ids = [
        u.id for u in db.query(User.id).filter(
            User.college_id == college_id, User.role == "student"
        ).all()
    ]
    total = len(student_ids)
    if not total:
        return {"total_students": 0, "current_ready": 0, "forecast_3m": 0, "forecast_6m": 0, "forecast_12m": 0}

    analytics_rows = db.query(Analytics).filter(Analytics.user_id.in_(student_ids)).all()
    current_ready = sum(1 for a in analytics_rows if (a.total_problems_solved or 0) >= 150)

    # Estimate monthly growth rate from last 3 months of problem solving
    three_months_ago = datetime.utcnow() - timedelta(days=90)
    pa_ids = [
        pa.id for pa in db.query(PlatformAccount.id).filter(
            PlatformAccount.user_id.in_(student_ids)
        ).all()
    ]
    recent_problems = db.query(func.count(ProblemStats.id)).filter(
        ProblemStats.platform_account_id.in_(pa_ids),
        ProblemStats.solved_at >= three_months_ago,
        ProblemStats.is_solved == True,
    ).scalar() or 0

    # Monthly avg problems per student
    monthly_avg = recent_problems / max(total, 1) / 3

    # Project: how many students will cross 150 threshold
    not_ready = [a for a in analytics_rows if (a.total_problems_solved or 0) < 150]

    def _forecast(months_ahead: int) -> int:
        additional_problems = monthly_avg * months_ahead
        will_cross = sum(
            1 for a in not_ready
            if (a.total_problems_solved or 0) + additional_problems >= 150
        )
        return min(current_ready + will_cross, total)

    f3 = _forecast(3)
    f6 = _forecast(6)
    f12 = _forecast(12)

    return {
        "total_students": total,
        "current_ready": current_ready,
        "current_ready_pct": round(current_ready / total * 100, 1),
        "forecast_3m": f3,
        "forecast_3m_pct": round(f3 / total * 100, 1),
        "forecast_6m": f6,
        "forecast_6m_pct": round(f6 / total * 100, 1),
        "forecast_12m": f12,
        "forecast_12m_pct": round(f12 / total * 100, 1),
        "monthly_avg_problems_per_student": round(monthly_avg, 1),
        "confidence": "medium" if monthly_avg > 0 else "low",
    }
