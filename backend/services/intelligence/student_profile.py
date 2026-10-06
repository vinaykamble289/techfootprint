"""
Unified Student Intelligence Engine
Aggregates all student data sources into a comprehensive intelligence profile
with employability scores, developer maturity, and placement readiness.
"""
from sqlalchemy.orm import Session
from sqlalchemy import and_, func
from typing import Dict, List, Optional
from datetime import datetime, timedelta
import math

from shared.models import (
    User, Analytics, PlatformAccount, ProblemStats,
    ContestStats, MentorFeedback, ActivityLog, Profile
)


# ── Scoring weights ────────────────────────────────────────────────────────────
EMPLOYABILITY_WEIGHTS = {
    "problems_solved": 0.30,
    "difficulty_distribution": 0.20,
    "consistency": 0.15,
    "contest_participation": 0.10,
    "platform_diversity": 0.10,
    "streak": 0.10,
    "topic_breadth": 0.05,
}

DEVELOPER_MATURITY_WEIGHTS = {
    "github_activity": 0.35,
    "project_complexity": 0.25,
    "code_quality": 0.20,
    "collaboration": 0.10,
    "documentation": 0.10,
}


def _sigmoid(x: float, midpoint: float = 0.5, steepness: float = 10.0) -> float:
    """Smooth sigmoid normalization to [0, 1]."""
    return 1.0 / (1.0 + math.exp(-steepness * (x - midpoint)))


def _clamp(val: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, val))


class StudentIntelligenceEngine:
    """
    Central engine that computes all intelligence scores for a student.
    All methods are stateless and accept a db session + user_id.
    """

    # ── Core profile aggregation ───────────────────────────────────────────────

    @staticmethod
    def get_unified_profile(db: Session, user_id: int) -> Dict:
        """
        Build the complete unified intelligence profile for a student.
        Returns a rich dict with all scores, trends, and recommendations.
        """
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return {}

        analytics = db.query(Analytics).filter(Analytics.user_id == user_id).first()
        profile = db.query(Profile).filter(Profile.user_id == user_id).first()
        platform_accounts = db.query(PlatformAccount).filter(
            PlatformAccount.user_id == user_id
        ).all()

        # Compute individual scores
        employability = StudentIntelligenceEngine.compute_employability_score(
            db, user_id, analytics, platform_accounts
        )
        placement_readiness = StudentIntelligenceEngine.compute_placement_readiness(
            db, user_id, analytics
        )
        consistency = StudentIntelligenceEngine.compute_consistency_score(
            db, user_id, analytics
        )
        skill_profile = StudentIntelligenceEngine.build_skill_profile(
            db, user_id, analytics
        )
        performance_trends = StudentIntelligenceEngine.get_performance_trends(
            db, user_id
        )
        recommendations = StudentIntelligenceEngine.generate_recommendations(
            analytics, skill_profile, employability
        )

        return {
            "user_id": user_id,
            "username": user.username,
            "full_name": user.full_name,
            "department": user.department,
            "batch_year": user.batch_year,
            "enrollment_number": user.enrollment_number,
            "github_username": profile.github_username if profile else None,
            "linkedin_url": profile.linkedin_url if profile else None,
            "scores": {
                "employability_score": round(employability["score"], 1),
                "placement_readiness_score": round(placement_readiness["score"], 1),
                "consistency_score": round(consistency["score"], 1),
                "developer_maturity_score": 0.0,  # populated by GitHub engine
            },
            "skill_profile": skill_profile,
            "performance_trends": performance_trends,
            "placement_readiness": placement_readiness,
            "employability_breakdown": employability["breakdown"],
            "recommendations": recommendations,
            "platform_summary": StudentIntelligenceEngine._platform_summary(
                platform_accounts
            ),
            "last_updated": datetime.utcnow().isoformat(),
        }

    # ── Employability Score (0–100) ────────────────────────────────────────────

    @staticmethod
    def compute_employability_score(
        db: Session,
        user_id: int,
        analytics: Optional[Analytics],
        platform_accounts: List[PlatformAccount],
    ) -> Dict:
        if not analytics:
            return {"score": 0.0, "breakdown": {}}

        total = analytics.total_problems_solved or 0
        easy = analytics.easy_solved or 0
        medium = analytics.medium_solved or 0
        hard = analytics.hard_solved or 0
        streak = analytics.current_streak or 0
        topic_dist = analytics.topic_distribution or {}
        platform_dist = analytics.platform_distribution or {}

        # 1. Problems solved (max 300 = full score)
        problems_score = _clamp(_sigmoid(total / 300, 0.5, 5) * 100)

        # 2. Difficulty distribution (reward hard problems)
        if total > 0:
            hard_ratio = hard / total
            medium_ratio = medium / total
            diff_score = _clamp((hard_ratio * 100 + medium_ratio * 60 + (1 - hard_ratio - medium_ratio) * 20))
        else:
            diff_score = 0.0

        # 3. Consistency (streak-based)
        consistency_score = _clamp(min(streak / 30 * 100, 100))

        # 4. Contest participation
        contest_count = db.query(func.count(ContestStats.id)).filter(
            ContestStats.platform_account_id.in_(
                [pa.id for pa in platform_accounts]
            )
        ).scalar() or 0
        contest_score = _clamp(min(contest_count / 10 * 100, 100))

        # 5. Platform diversity
        active_platforms = len([p for p in platform_accounts if p.last_synced_at])
        platform_score = _clamp(active_platforms / 4 * 100)

        # 6. Streak score
        streak_score = _clamp(min(streak / 60 * 100, 100))

        # 7. Topic breadth
        topic_count = len([t for t, c in topic_dist.items() if c >= 3])
        topic_score = _clamp(min(topic_count / 15 * 100, 100))

        breakdown = {
            "problems_solved": round(problems_score, 1),
            "difficulty_distribution": round(diff_score, 1),
            "consistency": round(consistency_score, 1),
            "contest_participation": round(contest_score, 1),
            "platform_diversity": round(platform_score, 1),
            "streak": round(streak_score, 1),
            "topic_breadth": round(topic_score, 1),
        }

        weighted = sum(
            breakdown[k] * EMPLOYABILITY_WEIGHTS[k]
            for k in EMPLOYABILITY_WEIGHTS
        )

        return {"score": _clamp(weighted), "breakdown": breakdown}

    # ── Placement Readiness Score (0–100) ──────────────────────────────────────

    @staticmethod
    def compute_placement_readiness(
        db: Session,
        user_id: int,
        analytics: Optional[Analytics],
    ) -> Dict:
        if not analytics:
            return {
                "score": 0.0,
                "tier": "Not Started",
                "missing_skills": [],
                "strengths": [],
            }

        total = analytics.total_problems_solved or 0
        medium = analytics.medium_solved or 0
        hard = analytics.hard_solved or 0
        streak = analytics.current_streak or 0
        topic_dist = analytics.topic_distribution or {}

        # Tier thresholds
        if total >= 300 and hard >= 30:
            tier = "Placement Ready"
            base_score = 85.0
        elif total >= 150 and medium >= 50:
            tier = "Moderate"
            base_score = 60.0
        elif total >= 50:
            tier = "Developing"
            base_score = 35.0
        else:
            tier = "Beginner"
            base_score = 10.0

        # Bonus factors
        bonus = 0.0
        if streak >= 30:
            bonus += 5.0
        if streak >= 60:
            bonus += 5.0
        if hard >= 50:
            bonus += 5.0

        score = _clamp(base_score + bonus)

        # Identify missing skills
        core_topics = {
            "arrays", "strings", "dynamic programming", "graphs",
            "trees", "binary search", "sorting", "hash table",
            "two pointers", "sliding window"
        }
        covered = {t.lower() for t in topic_dist.keys() if topic_dist[t] >= 2}
        missing = list(core_topics - covered)[:5]

        strengths = [
            t for t, c in sorted(topic_dist.items(), key=lambda x: -x[1])
            if c >= 5
        ][:5]

        return {
            "score": score,
            "tier": tier,
            "missing_skills": missing,
            "strengths": strengths,
            "problems_needed": max(0, 300 - total),
            "hard_needed": max(0, 30 - hard),
        }

    # ── Consistency Score (0–100) ──────────────────────────────────────────────

    @staticmethod
    def compute_consistency_score(
        db: Session,
        user_id: int,
        analytics: Optional[Analytics],
    ) -> Dict:
        if not analytics:
            return {"score": 0.0, "current_streak": 0, "longest_streak": 0}

        current = analytics.current_streak or 0
        longest = analytics.longest_streak or 0

        # Activity in last 30 days
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        active_days = db.query(
            func.count(func.distinct(func.date(ProblemStats.solved_at)))
        ).join(
            PlatformAccount, ProblemStats.platform_account_id == PlatformAccount.id
        ).filter(
            and_(
                PlatformAccount.user_id == user_id,
                ProblemStats.solved_at >= thirty_days_ago,
            )
        ).scalar() or 0

        # Score: 40% current streak, 30% longest streak, 30% recent activity
        streak_component = min(current / 30, 1.0) * 40
        longest_component = min(longest / 60, 1.0) * 30
        activity_component = min(active_days / 20, 1.0) * 30

        score = _clamp(streak_component + longest_component + activity_component)

        return {
            "score": score,
            "current_streak": current,
            "longest_streak": longest,
            "active_days_last_30": active_days,
        }

    # ── Skill Profile ──────────────────────────────────────────────────────────

    @staticmethod
    def build_skill_profile(
        db: Session,
        user_id: int,
        analytics: Optional[Analytics],
    ) -> Dict:
        if not analytics:
            return {"topics": {}, "tier": "Beginner", "top_skills": []}

        total = analytics.total_problems_solved or 0
        topic_dist = analytics.topic_distribution or {}

        # Skill tier
        if total >= 500:
            tier = "Expert"
        elif total >= 300:
            tier = "Advanced"
        elif total >= 150:
            tier = "Intermediate"
        elif total >= 50:
            tier = "Novice"
        else:
            tier = "Beginner"

        # Normalize topic scores to 0–100
        max_count = max(topic_dist.values()) if topic_dist else 1
        normalized_topics = {
            topic: round(min(count / max_count * 100, 100), 1)
            for topic, count in topic_dist.items()
        }

        top_skills = sorted(
            normalized_topics.items(), key=lambda x: -x[1]
        )[:10]

        return {
            "tier": tier,
            "total_problems": total,
            "easy": analytics.easy_solved or 0,
            "medium": analytics.medium_solved or 0,
            "hard": analytics.hard_solved or 0,
            "topics": normalized_topics,
            "top_skills": [{"skill": s, "score": v} for s, v in top_skills],
            "platform_distribution": analytics.platform_distribution or {},
        }

    # ── Performance Trends ─────────────────────────────────────────────────────

    @staticmethod
    def get_performance_trends(db: Session, user_id: int) -> List[Dict]:
        """Monthly problem-solving trend for the last 6 months."""
        six_months_ago = datetime.utcnow() - timedelta(days=180)

        rows = db.query(
            func.date_trunc("month", ProblemStats.solved_at).label("month"),
            func.count(ProblemStats.id).label("count"),
        ).join(
            PlatformAccount, ProblemStats.platform_account_id == PlatformAccount.id
        ).filter(
            and_(
                PlatformAccount.user_id == user_id,
                ProblemStats.solved_at >= six_months_ago,
                ProblemStats.is_solved == True,
            )
        ).group_by("month").order_by("month").all()

        return [
            {
                "month": row.month.strftime("%b %Y") if row.month else "Unknown",
                "problems_solved": row.count,
            }
            for row in rows
        ]

    # ── Recommendations ────────────────────────────────────────────────────────

    @staticmethod
    def generate_recommendations(
        analytics: Optional[Analytics],
        skill_profile: Dict,
        employability: Dict,
    ) -> List[Dict]:
        recs = []
        if not analytics:
            recs.append({
                "type": "onboarding",
                "priority": "high",
                "message": "Connect your coding platforms to start tracking progress.",
                "action": "Go to Platforms",
            })
            return recs

        total = analytics.total_problems_solved or 0
        hard = analytics.hard_solved or 0
        streak = analytics.current_streak or 0
        breakdown = employability.get("breakdown", {})

        if total < 50:
            recs.append({
                "type": "volume",
                "priority": "high",
                "message": "Solve at least 50 problems to establish a baseline skill profile.",
                "action": "Start with Easy problems",
            })
        elif total < 150:
            recs.append({
                "type": "volume",
                "priority": "medium",
                "message": f"You need {150 - total} more problems to reach Moderate placement readiness.",
                "action": "Focus on Medium difficulty",
            })

        if hard < 20 and total >= 100:
            recs.append({
                "type": "difficulty",
                "priority": "medium",
                "message": "Increase Hard problem attempts to improve interview readiness.",
                "action": "Try Hard problems on LeetCode",
            })

        if streak < 7:
            recs.append({
                "type": "consistency",
                "priority": "high",
                "message": "Build a daily coding habit. Even 1 problem/day compounds significantly.",
                "action": "Set a daily reminder",
            })

        if breakdown.get("platform_diversity", 0) < 50:
            recs.append({
                "type": "diversity",
                "priority": "low",
                "message": "Connect more platforms (Codeforces, CodeChef) to diversify your profile.",
                "action": "Connect Platforms",
            })

        if breakdown.get("contest_participation", 0) < 30:
            recs.append({
                "type": "contests",
                "priority": "medium",
                "message": "Participate in contests to build competitive programming experience.",
                "action": "Join a LeetCode Weekly Contest",
            })

        return recs[:5]

    # ── Helpers ────────────────────────────────────────────────────────────────

    @staticmethod
    def _platform_summary(platform_accounts: List[PlatformAccount]) -> List[Dict]:
        return [
            {
                "platform": pa.platform_name,
                "username": pa.platform_username,
                "is_verified": pa.is_verified,
                "last_synced": pa.last_synced_at.isoformat() if pa.last_synced_at else None,
                "profile_stats": pa.profile_stats or {},
            }
            for pa in platform_accounts
        ]

    # ── Batch intelligence ─────────────────────────────────────────────────────

    @staticmethod
    def get_batch_intelligence(
        db: Session, college_id: int, batch_year: int
    ) -> Dict:
        """Aggregate intelligence scores for an entire batch."""
        students = db.query(User).filter(
            and_(
                User.college_id == college_id,
                User.batch_year == batch_year,
                User.role == "student",
            )
        ).all()

        if not students:
            return {"batch_year": batch_year, "students": [], "summary": {}}

        profiles = []
        for student in students:
            analytics = db.query(Analytics).filter(
                Analytics.user_id == student.id
            ).first()
            platform_accounts = db.query(PlatformAccount).filter(
                PlatformAccount.user_id == student.id
            ).all()

            emp = StudentIntelligenceEngine.compute_employability_score(
                db, student.id, analytics, platform_accounts
            )
            pr = StudentIntelligenceEngine.compute_placement_readiness(
                db, student.id, analytics
            )

            profiles.append({
                "user_id": student.id,
                "username": student.username,
                "full_name": student.full_name,
                "department": student.department,
                "employability_score": round(emp["score"], 1),
                "placement_readiness_score": round(pr["score"], 1),
                "placement_tier": pr["tier"],
                "total_problems": analytics.total_problems_solved if analytics else 0,
                "current_streak": analytics.current_streak if analytics else 0,
            })

        # Summary stats
        scores = [p["employability_score"] for p in profiles]
        avg_score = sum(scores) / len(scores) if scores else 0
        tier_dist = {}
        for p in profiles:
            t = p["placement_tier"]
            tier_dist[t] = tier_dist.get(t, 0) + 1

        return {
            "batch_year": batch_year,
            "total_students": len(profiles),
            "avg_employability_score": round(avg_score, 1),
            "tier_distribution": tier_dist,
            "top_performers": sorted(
                profiles, key=lambda x: -x["employability_score"]
            )[:10],
            "students": profiles,
        }
