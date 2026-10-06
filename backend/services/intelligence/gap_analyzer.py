"""
Institutional Gap Analysis Engine
Generates management-level analytics: skill heatmaps, curriculum gaps,
department comparisons, and AI-powered institutional insights.
"""
from sqlalchemy.orm import Session
from sqlalchemy import and_, func
from typing import Dict, List, Optional
from datetime import datetime, timedelta

from shared.models import (
    User, Analytics, PlatformAccount, ProblemStats, ContestStats
)


# ── Industry benchmark skills ──────────────────────────────────────────────────
INDUSTRY_REQUIRED_SKILLS = {
    "product_companies": [
        "dynamic programming", "graphs", "trees", "binary search",
        "system design", "arrays", "strings", "hash table",
        "two pointers", "sliding window", "recursion", "backtracking",
    ],
    "service_companies": [
        "arrays", "strings", "sorting", "sql", "java", "python",
        "object oriented programming", "data structures",
    ],
    "startups": [
        "python", "javascript", "rest api", "docker", "git",
        "databases", "system design", "react",
    ],
    "data_science": [
        "python", "machine learning", "statistics", "sql",
        "data structures", "numpy", "pandas",
    ],
}

SKILL_IMPORTANCE = {
    "dynamic programming": 10,
    "graphs": 9,
    "trees": 9,
    "binary search": 8,
    "arrays": 10,
    "strings": 10,
    "hash table": 9,
    "two pointers": 8,
    "sliding window": 7,
    "system design": 9,
    "sql": 8,
    "recursion": 8,
    "backtracking": 7,
    "sorting": 8,
    "greedy": 7,
    "bit manipulation": 6,
    "math": 6,
    "stack": 8,
    "queue": 7,
    "heap": 8,
    "linked list": 8,
}


class GapAnalysisEngine:
    """
    Analyzes institutional skill gaps and generates actionable insights.
    """

    @staticmethod
    def generate_skill_heatmap(
        db: Session, college_id: int, department: Optional[str] = None
    ) -> Dict:
        """
        Generate a skill coverage heatmap for the institution.
        Returns topic coverage percentages across all students.
        """
        filters = [
            User.college_id == college_id,
            User.role == "student",
            User.is_active == True,
        ]
        if department:
            filters.append(User.department == department)

        students = db.query(User).filter(and_(*filters)).all()
        if not students:
            return {"heatmap": {}, "total_students": 0}

        student_ids = [s.id for s in students]
        analytics_list = db.query(Analytics).filter(
            Analytics.user_id.in_(student_ids)
        ).all()

        # Aggregate topic coverage
        topic_coverage: Dict[str, int] = {}
        for analytics in analytics_list:
            topic_dist = analytics.topic_distribution or {}
            for topic, count in topic_dist.items():
                if count >= 2:  # At least 2 problems = some exposure
                    topic_coverage[topic] = topic_coverage.get(topic, 0) + 1

        total = len(students)
        heatmap = {
            topic: {
                "students_covered": count,
                "coverage_pct": round(count / total * 100, 1),
                "importance": SKILL_IMPORTANCE.get(topic.lower(), 5),
                "gap_severity": GapAnalysisEngine._gap_severity(
                    count / total, SKILL_IMPORTANCE.get(topic.lower(), 5)
                ),
            }
            for topic, count in sorted(
                topic_coverage.items(), key=lambda x: -x[1]
            )
        }

        return {
            "heatmap": heatmap,
            "total_students": total,
            "department": department,
            "generated_at": datetime.utcnow().isoformat(),
        }

    @staticmethod
    def identify_curriculum_gaps(
        db: Session,
        college_id: int,
        target_industry: str = "product_companies",
    ) -> Dict:
        """
        Compare student skill coverage against industry requirements.
        Returns curriculum-industry mismatch analysis.
        """
        students = db.query(User).filter(
            and_(
                User.college_id == college_id,
                User.role == "student",
                User.is_active == True,
            )
        ).all()

        if not students:
            return {"gaps": [], "coverage": {}}

        student_ids = [s.id for s in students]
        analytics_list = db.query(Analytics).filter(
            Analytics.user_id.in_(student_ids)
        ).all()

        # Aggregate topic coverage
        topic_coverage: Dict[str, float] = {}
        for analytics in analytics_list:
            topic_dist = analytics.topic_distribution or {}
            for topic, count in topic_dist.items():
                if count >= 2:
                    topic_coverage[topic.lower()] = (
                        topic_coverage.get(topic.lower(), 0) + 1
                    )

        total = len(students)
        required_skills = INDUSTRY_REQUIRED_SKILLS.get(
            target_industry, INDUSTRY_REQUIRED_SKILLS["product_companies"]
        )

        gaps = []
        coverage = {}

        for skill in required_skills:
            covered_count = topic_coverage.get(skill, 0)
            coverage_pct = (covered_count / total * 100) if total > 0 else 0
            importance = SKILL_IMPORTANCE.get(skill, 5)

            coverage[skill] = round(coverage_pct, 1)

            if coverage_pct < 50:  # Less than 50% coverage = gap
                gaps.append({
                    "skill": skill,
                    "coverage_pct": round(coverage_pct, 1),
                    "students_covered": int(covered_count),
                    "students_missing": total - int(covered_count),
                    "importance": importance,
                    "severity": GapAnalysisEngine._gap_severity(
                        coverage_pct / 100, importance
                    ),
                    "recommendation": GapAnalysisEngine._skill_recommendation(skill),
                })

        # Sort by severity
        gaps.sort(key=lambda x: -x["importance"] * (1 - x["coverage_pct"] / 100))

        return {
            "target_industry": target_industry,
            "total_students": total,
            "required_skills": required_skills,
            "skill_coverage": coverage,
            "gaps": gaps,
            "overall_readiness_pct": round(
                sum(coverage.values()) / len(required_skills) if required_skills else 0, 1
            ),
            "critical_gaps": [g for g in gaps if g["severity"] == "critical"][:5],
            "ai_insights": GapAnalysisEngine._generate_ai_insights(gaps, coverage, total),
        }

    @staticmethod
    def get_department_comparison(
        db: Session, college_id: int
    ) -> Dict:
        """
        Compare departments on key metrics: avg problems, placement readiness,
        skill diversity, and activity.
        """
        departments = db.query(User.department).filter(
            and_(
                User.college_id == college_id,
                User.role == "student",
                User.department.isnot(None),
            )
        ).distinct().all()

        dept_stats = []
        for (dept,) in departments:
            students = db.query(User).filter(
                and_(
                    User.college_id == college_id,
                    User.department == dept,
                    User.role == "student",
                )
            ).all()

            student_ids = [s.id for s in students]
            analytics_list = db.query(Analytics).filter(
                Analytics.user_id.in_(student_ids)
            ).all()

            if not analytics_list:
                continue

            total_students = len(students)
            avg_problems = sum(
                a.total_problems_solved for a in analytics_list
            ) / total_students
            avg_streak = sum(
                a.current_streak for a in analytics_list
            ) / total_students

            # Placement readiness
            ready = sum(
                1 for a in analytics_list if a.total_problems_solved >= 150
            )
            readiness_pct = ready / total_students * 100 if total_students > 0 else 0

            # Skill diversity
            all_topics: set = set()
            for a in analytics_list:
                if a.topic_distribution:
                    all_topics.update(a.topic_distribution.keys())

            dept_stats.append({
                "department": dept,
                "total_students": total_students,
                "avg_problems_solved": round(avg_problems, 1),
                "avg_streak": round(avg_streak, 1),
                "placement_readiness_pct": round(readiness_pct, 1),
                "placement_ready_count": ready,
                "skill_diversity": len(all_topics),
                "performance_tier": GapAnalysisEngine._dept_tier(avg_problems),
            })

        dept_stats.sort(key=lambda x: -x["avg_problems_solved"])

        return {
            "departments": dept_stats,
            "best_performing": dept_stats[0]["department"] if dept_stats else None,
            "needs_attention": [
                d["department"]
                for d in dept_stats
                if d["placement_readiness_pct"] < 30
            ],
        }

    @staticmethod
    def get_employability_trends(
        db: Session, college_id: int, months: int = 6
    ) -> Dict:
        """
        Track employability metric trends over time.
        """
        cutoff = datetime.utcnow() - timedelta(days=months * 30)

        students = db.query(User).filter(
            and_(
                User.college_id == college_id,
                User.role == "student",
            )
        ).all()

        student_ids = [s.id for s in students]

        # Monthly problem-solving activity
        rows = db.query(
            func.date_trunc("month", ProblemStats.solved_at).label("month"),
            func.count(ProblemStats.id).label("problems"),
            func.count(func.distinct(PlatformAccount.user_id)).label("active_students"),
        ).join(
            PlatformAccount, ProblemStats.platform_account_id == PlatformAccount.id
        ).filter(
            and_(
                PlatformAccount.user_id.in_(student_ids),
                ProblemStats.solved_at >= cutoff,
                ProblemStats.is_solved == True,
            )
        ).group_by("month").order_by("month").all()

        trends = [
            {
                "month": row.month.strftime("%b %Y") if row.month else "Unknown",
                "problems_solved": row.problems,
                "active_students": row.active_students,
                "avg_per_student": round(
                    row.problems / max(row.active_students, 1), 1
                ),
            }
            for row in rows
        ]

        return {
            "trends": trends,
            "total_students": len(students),
            "period_months": months,
        }

    @staticmethod
    def get_training_recommendations(
        db: Session, college_id: int
    ) -> List[Dict]:
        """
        Generate training program recommendations based on gap analysis.
        """
        gap_analysis = GapAnalysisEngine.identify_curriculum_gaps(
            db, college_id, "product_companies"
        )
        gaps = gap_analysis.get("gaps", [])

        recommendations = []
        for gap in gaps[:8]:
            skill = gap["skill"]
            severity = gap["severity"]

            recommendations.append({
                "skill": skill,
                "severity": severity,
                "coverage_pct": gap["coverage_pct"],
                "training_type": GapAnalysisEngine._training_type(skill),
                "suggested_duration": "2 weeks" if severity == "critical" else "1 week",
                "suggested_format": "Workshop + Practice",
                "resources": GapAnalysisEngine._skill_recommendation(skill),
                "expected_impact": f"Improve {skill} coverage from {gap['coverage_pct']}% to 70%+",
            })

        return recommendations

    # ── Helpers ────────────────────────────────────────────────────────────────

    @staticmethod
    def _gap_severity(coverage_ratio: float, importance: int) -> str:
        gap = (1 - coverage_ratio) * importance
        if gap >= 7:
            return "critical"
        elif gap >= 4:
            return "high"
        elif gap >= 2:
            return "medium"
        return "low"

    @staticmethod
    def _dept_tier(avg_problems: float) -> str:
        if avg_problems >= 200:
            return "Excellent"
        elif avg_problems >= 100:
            return "Good"
        elif avg_problems >= 50:
            return "Average"
        return "Needs Improvement"

    @staticmethod
    def _skill_recommendation(skill: str) -> str:
        recommendations = {
            "dynamic programming": "LeetCode DP Study Plan (30 problems)",
            "graphs": "LeetCode Graph Study Plan + CLRS Chapter 22-25",
            "trees": "LeetCode Tree Study Plan",
            "binary search": "LeetCode Binary Search Study Plan",
            "system design": "Grokking System Design Interview",
            "sql": "SQLZoo + LeetCode Database problems",
            "arrays": "LeetCode Array Study Plan",
            "strings": "LeetCode String Study Plan",
            "hash table": "LeetCode Hash Table Study Plan",
            "two pointers": "LeetCode Two Pointers Study Plan",
        }
        return recommendations.get(
            skill, f"Practice {skill} problems on LeetCode/Codeforces"
        )

    @staticmethod
    def _training_type(skill: str) -> str:
        algorithmic = {
            "dynamic programming", "graphs", "trees", "binary search",
            "two pointers", "sliding window", "recursion", "backtracking",
        }
        if skill in algorithmic:
            return "Algorithm Workshop"
        return "Technical Workshop"

    @staticmethod
    def _generate_ai_insights(
        gaps: List[Dict],
        coverage: Dict[str, float],
        total_students: int,
    ) -> List[str]:
        """Generate human-readable AI insights from gap analysis."""
        insights = []

        critical_gaps = [g for g in gaps if g["severity"] == "critical"]
        if critical_gaps:
            skills_str = ", ".join(g["skill"] for g in critical_gaps[:3])
            insights.append(
                f"Critical skill gaps detected in: {skills_str}. "
                f"Less than 30% of students have exposure to these high-importance topics."
            )

        low_coverage = [
            (skill, pct)
            for skill, pct in coverage.items()
            if pct < 20
        ]
        if low_coverage:
            insights.append(
                f"{len(low_coverage)} required skills have less than 20% student coverage, "
                f"indicating significant curriculum-industry misalignment."
            )

        dp_coverage = coverage.get("dynamic programming", 0)
        if dp_coverage < 40:
            insights.append(
                f"Dynamic Programming coverage is only {dp_coverage:.0f}%. "
                f"This is a critical topic for product company interviews (FAANG/MAANG)."
            )

        system_design = coverage.get("system design", 0)
        if system_design < 30:
            insights.append(
                "System Design exposure is critically low. "
                "Consider adding a dedicated System Design course to the curriculum."
            )

        if not insights:
            insights.append(
                "Overall skill coverage is reasonable. "
                "Focus on increasing hard problem exposure and contest participation."
            )

        return insights
