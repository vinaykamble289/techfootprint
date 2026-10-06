"""
RAG-based Management Chatbot — with real LLM integration.
Conversational analytics assistant with role-based access control.
Answers natural language queries about students, departments, and placement.
Stores conversation history per session (last 10 turns in memory).
Persists conversations to ChatbotConversation model.
"""
from sqlalchemy.orm import Session
from sqlalchemy import and_, func
from typing import Dict, List, Optional
from datetime import datetime, timedelta
import re
import logging

from shared.models import (
    User, Analytics, PlatformAccount, College,
    ChatbotConversation, ContestStats, GitHubAnalysis, MentorAssignment
)
from services.intelligence.student_profile import StudentIntelligenceEngine
from services.intelligence.gap_analyzer import GapAnalysisEngine
from services.intelligence.placement_matcher import PlacementMatchingEngine
from services.intelligence.llm_service import (
    generate_chatbot_response_with_llm,
    is_llm_available,
)

logger = logging.getLogger(__name__)

# ── In-memory conversation history (session_key → list of turns) ───────────────
_conversation_store: Dict[str, List[Dict]] = {}
MAX_HISTORY = 10


def _session_key(user_id: int) -> str:
    return f"user_{user_id}"


def _get_history(user_id: int) -> List[Dict]:
    return _conversation_store.get(_session_key(user_id), [])


def _append_history(user_id: int, role: str, content: str) -> None:
    key = _session_key(user_id)
    history = _conversation_store.setdefault(key, [])
    history.append({"role": role, "content": content})
    # Keep only last MAX_HISTORY turns
    if len(history) > MAX_HISTORY:
        _conversation_store[key] = history[-MAX_HISTORY:]


# ── Intent patterns ────────────────────────────────────────────────────────────
INTENT_PATTERNS = {
    "top_students": [
        r"top\s+\d*\s*student",
        r"best\s+student",
        r"placement.ready",
        r"highest\s+score",
        r"rank.*student",
    ],
    "student_analysis": [
        r"analyze\s+student",
        r"student\s+profile",
        r"how\s+is\s+\w+\s+doing",
        r"show\s+me\s+\w+",
        r"tell\s+me\s+about\s+\w+",
    ],
    "skill_search": [
        r"skilled\s+in",
        r"know\s+\w+",
        r"expert\s+in",
        r"students\s+with\s+\w+",
        r"who\s+knows",
        r"find\s+students.*\w+",
    ],
    "department_report": [
        r"department\s+report",
        r"dept\s+analysis",
        r"department\s+performance",
        r"compare\s+department",
        r"which\s+department",
    ],
    "placement_analysis": [
        r"placement\s+weak",
        r"why.*placement",
        r"placement\s+analysis",
        r"placement\s+rate",
        r"placement\s+ready",
    ],
    "startup_fit": [
        r"startup",
        r"entrepreneurship",
        r"innovative\s+student",
    ],
    "backend_skills": [
        r"backend",
        r"api\s+developer",
        r"server.side",
        r"fastapi|django|flask|node",
    ],
    "inactive_students": [
        r"inactive",
        r"not\s+active",
        r"haven.t\s+solved",
        r"low\s+activity",
    ],
    "gap_analysis": [
        r"gap\s+analysis",
        r"curriculum\s+gap",
        r"missing\s+skill",
        r"weak\s+area",
        r"what.*lacking",
    ],
    "college_overview": [
        r"college\s+overview",
        r"institution\s+summary",
        r"overall\s+performance",
        r"college\s+stats",
    ],
    "batch_report": [
        r"batch\s+report",
        r"batch\s+\d{4}",
        r"year\s+\d{4}",
        r"batch\s+performance",
        r"batch\s+analysis",
    ],
    "risk_students": [
        r"risk\s+student",
        r"at.risk",
        r"struggling\s+student",
        r"needs\s+attention",
        r"danger\s+of\s+failing",
    ],
    "contest_performance": [
        r"contest\s+performance",
        r"contest\s+rating",
        r"competitive\s+programming",
        r"codeforces\s+rating",
        r"contest\s+rank",
    ],
    "github_report": [
        r"github\s+report",
        r"github\s+activity",
        r"github\s+stats",
        r"who\s+has\s+github",
        r"github\s+connected",
    ],
    "compare_students": [
        r"compare\s+student",
        r"vs\s+student",
        r"difference\s+between",
        r"compare\s+\w+\s+and\s+\w+",
        r"who\s+is\s+better",
    ],
}


def _detect_intent(query: str) -> str:
    query_lower = query.lower()
    for intent, patterns in INTENT_PATTERNS.items():
        for pattern in patterns:
            if re.search(pattern, query_lower):
                return intent
    return "general"


def _extract_number(text: str, default: int = 10) -> int:
    match = re.search(r'\b(\d+)\b', text)
    return int(match.group(1)) if match else default


def _extract_skill(text: str) -> Optional[str]:
    patterns = [
        r"skilled\s+in\s+([a-zA-Z+#.]+(?:\s[a-zA-Z+#.]+)?)",
        r"know\s+([a-zA-Z+#.]+(?:\s[a-zA-Z+#.]+)?)",
        r"expert\s+in\s+([a-zA-Z+#.]+(?:\s[a-zA-Z+#.]+)?)",
        r"with\s+([a-zA-Z+#.]+(?:\s[a-zA-Z+#.]+)?)\s+skill",
        r"in\s+([a-zA-Z+#.]+(?:\s[a-zA-Z+#.]+)?)",
    ]
    for pattern in patterns:
        match = re.search(pattern, text.lower())
        if match:
            skill = match.group(1).strip()
            if len(skill) > 1 and skill not in {"the", "a", "an", "this", "that"}:
                return skill
    return None


def _save_conversation(
    db: Session,
    user_id: int,
    query: str,
    intent: str,
    response: str,
    response_data: Optional[Dict],
) -> None:
    try:
        conv = ChatbotConversation(
            user_id=user_id,
            query=query,
            intent=intent,
            response=response,
            response_data=response_data,
        )
        db.add(conv)
        db.commit()
    except Exception as e:
        logger.warning("Failed to save chatbot conversation: %s", e)
        db.rollback()


class RAGChatbot:
    """
    Retrieval-Augmented Generation chatbot for institutional analytics.
    Retrieves relevant data from the database and generates responses via LLM
    when available, falling back to template responses otherwise.
    """

    def __init__(self, llm_client=None):
        self.llm = llm_client  # kept for backward compat; actual LLM via llm_service

    def query(
        self,
        db: Session,
        user_query: str,
        current_user: User,
        context: Optional[Dict] = None,
    ) -> Dict:
        """
        Process a natural language query and return a structured response.
        Enforces role-based access control.
        """
        if current_user.role not in [
            "management", "dept_admin", "faculty", "super_admin"
        ]:
            return {
                "response": "You don't have permission to use the analytics chatbot.",
                "data": None,
                "intent": "unauthorized",
            }

        college_id = current_user.college_id
        if not college_id and current_user.role != "super_admin":
            return {
                "response": "Your account is not associated with a college.",
                "data": None,
                "intent": "error",
            }

        intent = _detect_intent(user_query)
        history = _get_history(current_user.id)

        handlers = {
            "top_students": self._handle_top_students,
            "student_analysis": self._handle_student_analysis,
            "skill_search": self._handle_skill_search,
            "department_report": self._handle_department_report,
            "placement_analysis": self._handle_placement_analysis,
            "startup_fit": self._handle_startup_fit,
            "backend_skills": self._handle_backend_skills,
            "inactive_students": self._handle_inactive_students,
            "gap_analysis": self._handle_gap_analysis,
            "college_overview": self._handle_college_overview,
            "batch_report": self._handle_batch_report,
            "risk_students": self._handle_risk_students,
            "contest_performance": self._handle_contest_performance,
            "github_report": self._handle_github_report,
            "compare_students": self._handle_compare_students,
            "general": self._handle_general,
        }

        handler = handlers.get(intent, self._handle_general)
        result = handler(db, user_query, college_id, current_user)

        template_response = result["response"]
        data = result.get("data")

        # Enhance with LLM if available
        final_response = template_response
        if is_llm_available() and data:
            try:
                llm_text = generate_chatbot_response_with_llm(
                    query=user_query,
                    context_data={"intent": intent, "data": data},
                    conversation_history=history,
                )
                if llm_text and len(llm_text.strip()) > 20:
                    final_response = llm_text
            except Exception as e:
                logger.warning("LLM chatbot enhancement failed: %s", e)

        # Update conversation history
        _append_history(current_user.id, "user", user_query)
        _append_history(current_user.id, "assistant", final_response)

        # Persist to DB
        _save_conversation(db, current_user.id, user_query, intent, final_response, data)

        return {
            "intent": intent,
            "query": user_query,
            "response": final_response,
            "data": data,
            "suggestions": result.get("suggestions", []),
            "timestamp": datetime.utcnow().isoformat(),
            "llm_enhanced": is_llm_available(),
        }

    # ── Intent Handlers ────────────────────────────────────────────────────────

    def _handle_top_students(self, db, query, college_id, user):
        n = _extract_number(query, 10)
        students = db.query(User).filter(
            and_(User.college_id == college_id, User.role == "student")
        ).all()
        profiles = []
        for student in students:
            analytics = db.query(Analytics).filter(Analytics.user_id == student.id).first()
            if analytics:
                profiles.append({
                    "user_id": student.id,
                    "username": student.username,
                    "full_name": student.full_name,
                    "department": student.department,
                    "batch_year": student.batch_year,
                    "total_problems": analytics.total_problems_solved,
                    "hard_solved": analytics.hard_solved,
                    "current_streak": analytics.current_streak,
                })
        profiles.sort(key=lambda x: -x["total_problems"])
        top = profiles[:n]
        response = f"Here are the top {len(top)} placement-ready students:\n\n"
        for i, p in enumerate(top, 1):
            response += (
                f"{i}. **{p['full_name'] or p['username']}** "
                f"({p['department'] or 'N/A'}, Batch {p['batch_year'] or 'N/A'}) — "
                f"{p['total_problems']} problems, {p['hard_solved']} hard, "
                f"{p['current_streak']}d streak\n"
            )
        return {
            "response": response,
            "data": {"students": top, "total_found": len(profiles)},
            "suggestions": [
                "Show me their skill breakdown",
                "Which of these are ready for product companies?",
                "Show risk students",
            ],
        }

    def _handle_student_analysis(self, db, query, college_id, user):
        words = query.lower().split()
        target_user = None
        for word in words:
            if len(word) > 2 and word not in {
                "analyze", "student", "show", "tell", "about", "me", "the", "a"
            }:
                target_user = db.query(User).filter(
                    and_(User.college_id == college_id, User.username.ilike(f"%{word}%"))
                ).first()
                if target_user:
                    break
        if not target_user:
            return {
                "response": "Please specify a student username. Example: 'Analyze student john_doe'",
                "data": None,
                "suggestions": ["Show top students", "Search by skill"],
            }
        profile = StudentIntelligenceEngine.get_unified_profile(db, target_user.id)
        scores = profile.get("scores", {})
        skill = profile.get("skill_profile", {})
        pr = profile.get("placement_readiness", {})
        response = (
            f"**Student Analysis: {target_user.full_name or target_user.username}**\n\n"
            f"Department: {target_user.department or 'N/A'} | Batch: {target_user.batch_year or 'N/A'}\n\n"
            f"**Scores:**\n"
            f"- Employability: {scores.get('employability_score', 0)}/100\n"
            f"- Placement Readiness: {scores.get('placement_readiness_score', 0)}/100\n"
            f"- Consistency: {scores.get('consistency_score', 0)}/100\n\n"
            f"**Skill Tier:** {skill.get('tier', 'N/A')}\n"
            f"**Problems Solved:** {skill.get('total_problems', 0)} "
            f"(E:{skill.get('easy', 0)} M:{skill.get('medium', 0)} H:{skill.get('hard', 0)})\n\n"
            f"**Placement Status:** {pr.get('tier', 'N/A')}\n"
        )
        if pr.get("missing_skills"):
            response += f"**Missing Skills:** {', '.join(pr['missing_skills'][:4])}\n"
        return {
            "response": response,
            "data": profile,
            "suggestions": [
                f"What jobs is {target_user.username} suitable for?",
                f"Show {target_user.username}'s GitHub analysis",
                "Compare with batch average",
            ],
        }

    def _handle_skill_search(self, db, query, college_id, user):
        skill = _extract_skill(query)
        if not skill:
            return {
                "response": "Please specify a skill. Example: 'Find students skilled in FastAPI'",
                "data": None,
            }
        students = db.query(User).filter(
            and_(User.college_id == college_id, User.role == "student")
        ).all()
        matched = []
        for student in students:
            analytics = db.query(Analytics).filter(Analytics.user_id == student.id).first()
            if not analytics:
                continue
            topic_dist = analytics.topic_distribution or {}
            skill_lower = skill.lower()
            for topic, count in topic_dist.items():
                if skill_lower in topic.lower() and count >= 2:
                    matched.append({
                        "user_id": student.id,
                        "username": student.username,
                        "full_name": student.full_name,
                        "department": student.department,
                        "batch_year": student.batch_year,
                        "skill_count": count,
                        "total_problems": analytics.total_problems_solved,
                    })
                    break
        matched.sort(key=lambda x: -x["skill_count"])
        if not matched:
            response = f"No students found with strong '{skill}' skills. This may indicate a curriculum gap."
        else:
            response = f"Found **{len(matched)} students** with '{skill}' skills:\n\n"
            for i, s in enumerate(matched[:10], 1):
                response += (
                    f"{i}. {s['full_name'] or s['username']} "
                    f"({s['department'] or 'N/A'}) — {s['skill_count']} problems in this topic\n"
                )
        return {
            "response": response,
            "data": {"skill": skill, "students": matched[:20], "total": len(matched)},
            "suggestions": [f"Show gap analysis for {skill}", "Find students for a job requiring this skill"],
        }

    def _handle_department_report(self, db, query, college_id, user):
        comparison = GapAnalysisEngine.get_department_comparison(db, college_id)
        departments = comparison.get("departments", [])
        if not departments:
            return {"response": "No department data available.", "data": None}
        response = "**Department Performance Report**\n\n"
        for dept in departments:
            tier_emoji = {"Excellent": "🟢", "Good": "🔵", "Average": "🟡", "Needs Improvement": "🔴"}.get(
                dept["performance_tier"], "⚪"
            )
            response += (
                f"{tier_emoji} **{dept['department']}**\n"
                f"   Students: {dept['total_students']} | "
                f"Avg Problems: {dept['avg_problems_solved']} | "
                f"Placement Ready: {dept['placement_readiness_pct']}%\n\n"
            )
        best = comparison.get("best_performing")
        needs = comparison.get("needs_attention", [])
        if best:
            response += f"\n✅ **Best Performing:** {best}\n"
        if needs:
            response += f"⚠️ **Needs Attention:** {', '.join(needs)}\n"
        return {
            "response": response,
            "data": comparison,
            "suggestions": [
                "Show skill gaps for the weakest department",
                "What training is recommended?",
                "Compare batch-wise performance",
            ],
        }

    def _handle_placement_analysis(self, db, query, college_id, user):
        students = db.query(User).filter(
            and_(User.college_id == college_id, User.role == "student")
        ).all()
        total = len(students)
        if total == 0:
            return {"response": "No student data available.", "data": None}
        student_ids = [s.id for s in students]
        analytics_list = db.query(Analytics).filter(Analytics.user_id.in_(student_ids)).all()
        ready = sum(1 for a in analytics_list if a.total_problems_solved >= 150)
        moderate = sum(1 for a in analytics_list if 50 <= a.total_problems_solved < 150)
        needs_work = sum(1 for a in analytics_list if a.total_problems_solved < 50)
        no_data = total - len(analytics_list)
        ready_pct = round(ready / total * 100, 1)
        moderate_pct = round(moderate / total * 100, 1)
        needs_pct = round(needs_work / total * 100, 1)
        gap_data = GapAnalysisEngine.identify_curriculum_gaps(db, college_id)
        critical_gaps = gap_data.get("critical_gaps", [])
        response = (
            f"**Placement Readiness Analysis**\n\n"
            f"Total Students: {total}\n\n"
            f"🟢 **Ready** (≥150 problems): {ready} ({ready_pct}%)\n"
            f"🟡 **Moderate** (50-149): {moderate} ({moderate_pct}%)\n"
            f"🔴 **Needs Work** (<50): {needs_work} ({needs_pct}%)\n"
            f"⚪ **No Data**: {no_data}\n\n"
        )
        if ready_pct < 30:
            response += "⚠️ **Why placements may be weak:**\n- Less than 30% of students meet the minimum threshold\n"
            if critical_gaps:
                skills = ", ".join(g["skill"] for g in critical_gaps[:3])
                response += f"- Critical skill gaps in: {skills}\n"
            response += "- Recommend: Mandatory DSA training + weekly contests\n"
        return {
            "response": response,
            "data": {
                "ready": ready, "moderate": moderate, "needs_work": needs_work,
                "ready_pct": ready_pct, "critical_gaps": critical_gaps,
            },
            "suggestions": [
                "Show students who need immediate attention",
                "Generate training recommendations",
                "Which departments are dragging placement rates?",
            ],
        }

    def _handle_startup_fit(self, db, query, college_id, user):
        students = db.query(User).filter(
            and_(User.college_id == college_id, User.role == "student")
        ).all()
        startup_candidates = []
        for student in students:
            analytics = db.query(Analytics).filter(Analytics.user_id == student.id).first()
            if not analytics:
                continue
            topic_dist = analytics.topic_distribution or {}
            platform_dist = analytics.platform_distribution or {}
            skill_diversity = len(topic_dist)
            has_github = "github" in [k.lower() for k in platform_dist.keys()]
            total = analytics.total_problems_solved
            startup_score = (
                min(skill_diversity / 15 * 40, 40)
                + (20 if has_github else 0)
                + min(total / 200 * 40, 40)
            )
            if startup_score >= 40:
                startup_candidates.append({
                    "user_id": student.id,
                    "username": student.username,
                    "full_name": student.full_name,
                    "department": student.department,
                    "startup_score": round(startup_score, 1),
                    "skill_diversity": skill_diversity,
                    "has_github": has_github,
                    "total_problems": total,
                })
        startup_candidates.sort(key=lambda x: -x["startup_score"])
        top = startup_candidates[:10]
        response = f"**Students Suitable for Startups** ({len(startup_candidates)} found)\n\n"
        for i, s in enumerate(top, 1):
            github_tag = "🐙 GitHub" if s["has_github"] else ""
            response += (
                f"{i}. **{s['full_name'] or s['username']}** — "
                f"Score: {s['startup_score']}/100 | {s['skill_diversity']} skills | "
                f"{s['total_problems']} problems {github_tag}\n"
            )
        return {
            "response": response,
            "data": {"candidates": top, "total": len(startup_candidates)},
            "suggestions": ["Show their GitHub profiles", "What skills do these students have?"],
        }

    def _handle_backend_skills(self, db, query, college_id, user):
        return self._handle_skill_search(db, "students skilled in backend", college_id, user)

    def _handle_inactive_students(self, db, query, college_id, user):
        days = _extract_number(query, 14)
        cutoff = datetime.utcnow() - timedelta(days=days)
        students = db.query(User).filter(
            and_(User.college_id == college_id, User.role == "student")
        ).all()
        inactive = []
        for student in students:
            analytics = db.query(Analytics).filter(Analytics.user_id == student.id).first()
            last_active = analytics.last_calculated_at if analytics else None
            if not last_active or last_active < cutoff:
                inactive.append({
                    "user_id": student.id,
                    "username": student.username,
                    "full_name": student.full_name,
                    "department": student.department,
                    "batch_year": student.batch_year,
                    "last_active": last_active.isoformat() if last_active else None,
                    "total_problems": analytics.total_problems_solved if analytics else 0,
                })
        response = (
            f"**Inactive Students (>{days} days)**\n\n"
            f"Found **{len(inactive)} inactive students**\n\n"
        )
        for s in inactive[:10]:
            response += (
                f"- {s['full_name'] or s['username']} "
                f"({s['department'] or 'N/A'}, Batch {s['batch_year'] or 'N/A'}) — "
                f"Last active: {s['last_active'] or 'Never'}\n"
            )
        if len(inactive) > 10:
            response += f"\n...and {len(inactive) - 10} more."
        return {
            "response": response,
            "data": {"inactive_students": inactive, "total": len(inactive), "days": days},
            "suggestions": ["Assign mentors to these students", "Show their last activity"],
        }

    def _handle_gap_analysis(self, db, query, college_id, user):
        gap_data = GapAnalysisEngine.identify_curriculum_gaps(db, college_id)
        insights = gap_data.get("ai_insights", [])
        gaps = gap_data.get("gaps", [])
        overall = gap_data.get("overall_readiness_pct", 0)
        response = (
            f"**Curriculum Gap Analysis**\n\n"
            f"Overall Industry Readiness: **{overall}%**\n\n"
            f"**AI Insights:**\n"
        )
        for insight in insights:
            response += f"• {insight}\n"
        response += f"\n**Top Skill Gaps:**\n"
        for gap in gaps[:6]:
            severity_emoji = {"critical": "🔴", "high": "🟠", "medium": "🟡", "low": "🟢"}.get(
                gap["severity"], "⚪"
            )
            response += (
                f"{severity_emoji} **{gap['skill']}**: "
                f"{gap['coverage_pct']}% coverage "
                f"({gap['students_missing']} students missing)\n"
            )
        return {
            "response": response,
            "data": gap_data,
            "suggestions": [
                "Generate training recommendations",
                "Show department-wise gap breakdown",
                "What courses should we add to curriculum?",
            ],
        }

    def _handle_college_overview(self, db, query, college_id, user):
        students = db.query(User).filter(
            and_(User.college_id == college_id, User.role == "student")
        ).all()
        total = len(students)
        student_ids = [s.id for s in students]
        analytics_list = db.query(Analytics).filter(Analytics.user_id.in_(student_ids)).all()
        total_problems = sum(a.total_problems_solved for a in analytics_list)
        avg_problems = round(total_problems / total, 1) if total > 0 else 0
        ready = sum(1 for a in analytics_list if a.total_problems_solved >= 150)
        week_ago = datetime.utcnow() - timedelta(days=7)
        active = sum(
            1 for a in analytics_list
            if a.last_calculated_at and a.last_calculated_at >= week_ago
        )
        response = (
            f"**College Overview**\n\n"
            f"👥 Total Students: **{total}**\n"
            f"✅ Active (7 days): **{active}** ({round(active/total*100, 1) if total else 0}%)\n"
            f"📊 Total Problems Solved: **{total_problems:,}**\n"
            f"📈 Avg per Student: **{avg_problems}**\n"
            f"🎯 Placement Ready: **{ready}** ({round(ready/total*100, 1) if total else 0}%)\n"
        )
        return {
            "response": response,
            "data": {
                "total_students": total, "active_students": active,
                "total_problems": total_problems, "avg_problems": avg_problems,
                "placement_ready": ready,
            },
            "suggestions": ["Show department breakdown", "Who are the top performers?", "What are the main skill gaps?"],
        }

    def _handle_batch_report(self, db, query, college_id, user):
        """Report for a specific batch year."""
        batch_year = _extract_number(query, 0)
        students = db.query(User).filter(
            and_(User.college_id == college_id, User.role == "student")
        )
        if batch_year:
            students = students.filter(User.batch_year == batch_year)
        students = students.all()

        if not students:
            return {
                "response": f"No students found for batch {batch_year or 'all'}.",
                "data": None,
            }

        student_ids = [s.id for s in students]
        analytics_list = db.query(Analytics).filter(Analytics.user_id.in_(student_ids)).all()
        total = len(students)
        total_problems = sum(a.total_problems_solved for a in analytics_list)
        avg_problems = round(total_problems / max(len(analytics_list), 1), 1)
        ready = sum(1 for a in analytics_list if a.total_problems_solved >= 150)
        avg_streak = round(sum(a.current_streak for a in analytics_list) / max(len(analytics_list), 1), 1)

        response = (
            f"**Batch {batch_year or 'All'} Report**\n\n"
            f"👥 Total Students: **{total}**\n"
            f"📊 Total Problems Solved: **{total_problems:,}**\n"
            f"📈 Avg per Student: **{avg_problems}**\n"
            f"🔥 Avg Streak: **{avg_streak} days**\n"
            f"🎯 Placement Ready (≥150): **{ready}** ({round(ready/max(total,1)*100,1)}%)\n"
        )

        return {
            "response": response,
            "data": {
                "batch_year": batch_year,
                "total_students": total,
                "avg_problems": avg_problems,
                "placement_ready": ready,
                "avg_streak": avg_streak,
            },
            "suggestions": [
                "Show top students in this batch",
                "Show inactive students in this batch",
                "Compare with other batches",
            ],
        }

    def _handle_risk_students(self, db, query, college_id, user):
        """Students at risk — inactive AND low problem count."""
        cutoff = datetime.utcnow() - timedelta(days=14)
        students = db.query(User).filter(
            and_(User.college_id == college_id, User.role == "student")
        ).all()

        at_risk = []
        for s in students:
            a = db.query(Analytics).filter(Analytics.user_id == s.id).first()
            total = a.total_problems_solved if a else 0
            last_active = a.last_calculated_at if a else None
            is_inactive = not last_active or last_active < cutoff
            is_low = total < 50

            if is_inactive and is_low:
                risk = "high"
            elif is_inactive or is_low:
                risk = "medium"
            else:
                continue

            at_risk.append({
                "user_id": s.id,
                "username": s.username,
                "full_name": s.full_name,
                "department": s.department,
                "batch_year": s.batch_year,
                "total_problems": total,
                "risk_level": risk,
                "last_active": last_active.isoformat() if last_active else None,
            })

        at_risk.sort(key=lambda x: ({"high": 0, "medium": 1}[x["risk_level"]], -x["total_problems"]))
        high = sum(1 for r in at_risk if r["risk_level"] == "high")

        response = (
            f"**At-Risk Students Report**\n\n"
            f"🔴 High Risk: **{high}** (inactive + <50 problems)\n"
            f"🟡 Medium Risk: **{len(at_risk) - high}**\n\n"
        )
        for r in at_risk[:10]:
            emoji = "🔴" if r["risk_level"] == "high" else "🟡"
            response += (
                f"{emoji} {r['full_name'] or r['username']} "
                f"({r['department'] or 'N/A'}) — "
                f"{r['total_problems']} problems, "
                f"last active: {r['last_active'] or 'Never'}\n"
            )

        return {
            "response": response,
            "data": {"at_risk": at_risk, "high_risk": high, "total": len(at_risk)},
            "suggestions": [
                "Assign mentors to high-risk students",
                "Show their department breakdown",
                "Generate intervention plan",
            ],
        }

    def _handle_contest_performance(self, db, query, college_id, user):
        """Contest participation and rating analysis."""
        from shared.models import ContestStats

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
        pa_user_map = {
            pa.id: pa.user_id
            for pa in db.query(PlatformAccount).filter(PlatformAccount.id.in_(pa_ids)).all()
        }
        user_map = {
            u.id: u for u in db.query(User).filter(User.id.in_(student_ids)).all()
        }

        contests = db.query(ContestStats).filter(
            ContestStats.platform_account_id.in_(pa_ids)
        ).all()

        student_ratings: dict = {}
        for c in contests:
            uid = pa_user_map.get(c.platform_account_id)
            if not uid:
                continue
            if uid not in student_ratings:
                student_ratings[uid] = {"count": 0, "max_rating": 0}
            student_ratings[uid]["count"] += 1
            if c.rating:
                student_ratings[uid]["max_rating"] = max(
                    student_ratings[uid]["max_rating"], c.rating
                )

        participated = len(student_ratings)
        all_ratings = [v["max_rating"] for v in student_ratings.values() if v["max_rating"] > 0]
        avg_rating = round(sum(all_ratings) / len(all_ratings), 0) if all_ratings else 0

        top = sorted(
            [
                {
                    "username": user_map[uid].username if uid in user_map else "",
                    "full_name": user_map[uid].full_name if uid in user_map else "",
                    "department": user_map[uid].department if uid in user_map else "",
                    "contests": v["count"],
                    "max_rating": v["max_rating"],
                }
                for uid, v in student_ratings.items()
                if uid in user_map
            ],
            key=lambda x: -x["max_rating"],
        )[:5]

        response = (
            f"**Contest Performance Report**\n\n"
            f"🏆 Students Participated: **{participated}** / {len(student_ids)}\n"
            f"📊 Avg Max Rating: **{avg_rating}**\n\n"
            f"**Top Contest Performers:**\n"
        )
        for i, t in enumerate(top, 1):
            response += (
                f"{i}. {t['full_name'] or t['username']} "
                f"({t['department'] or 'N/A'}) — "
                f"Rating: {t['max_rating']}, {t['contests']} contests\n"
            )

        return {
            "response": response,
            "data": {
                "participated": participated,
                "total_students": len(student_ids),
                "avg_rating": avg_rating,
                "top_performers": top,
            },
            "suggestions": [
                "Show students who haven't participated in contests",
                "Which department has best contest performance?",
            ],
        }

    def _handle_github_report(self, db, query, college_id, user):
        """GitHub adoption and activity report."""
        student_ids = [
            u.id for u in db.query(User.id).filter(
                User.college_id == college_id, User.role == "student"
            ).all()
        ]
        total = len(student_ids)

        github_accounts = db.query(PlatformAccount).filter(
            PlatformAccount.user_id.in_(student_ids),
            PlatformAccount.platform_name == "github",
        ).all()
        github_user_ids = {pa.user_id for pa in github_accounts}
        with_github = len(github_user_ids)
        adoption_pct = round(with_github / max(total, 1) * 100, 1)

        response = (
            f"**GitHub Adoption Report**\n\n"
            f"🐙 Students with GitHub: **{with_github}** / {total} ({adoption_pct}%)\n"
            f"❌ Without GitHub: **{total - with_github}**\n\n"
        )

        if adoption_pct < 50:
            response += (
                "⚠️ **Low GitHub adoption.** Recommend:\n"
                "- Make GitHub account mandatory for all students\n"
                "- Run a GitHub workshop\n"
                "- Assign GitHub-based projects in curriculum\n"
            )

        return {
            "response": response,
            "data": {
                "total_students": total,
                "with_github": with_github,
                "without_github": total - with_github,
                "adoption_pct": adoption_pct,
            },
            "suggestions": [
                "Show students without GitHub",
                "Show top GitHub contributors",
                "Which department has best GitHub adoption?",
            ],
        }

    def _handle_compare_students(self, db, query, college_id, user):
        """Compare two students side by side."""
        words = [w for w in query.lower().split() if len(w) > 2 and w not in {
            "compare", "and", "vs", "versus", "between", "student", "the", "a"
        }]

        found_users = []
        for word in words:
            u = db.query(User).filter(
                and_(User.college_id == college_id, User.username.ilike(f"%{word}%"))
            ).first()
            if u and u not in found_users:
                found_users.append(u)
            if len(found_users) == 2:
                break

        if len(found_users) < 2:
            return {
                "response": "Please specify two student usernames. Example: 'Compare student alice and bob'",
                "data": None,
            }

        profiles = []
        for u in found_users:
            a = db.query(Analytics).filter(Analytics.user_id == u.id).first()
            profiles.append({
                "username": u.username,
                "full_name": u.full_name,
                "department": u.department,
                "total_problems": a.total_problems_solved if a else 0,
                "hard_solved": a.hard_solved if a else 0,
                "current_streak": a.current_streak if a else 0,
                "longest_streak": a.longest_streak if a else 0,
            })

        p1, p2 = profiles[0], profiles[1]
        response = (
            f"**Student Comparison**\n\n"
            f"| Metric | {p1['full_name'] or p1['username']} | {p2['full_name'] or p2['username']} |\n"
            f"|--------|------|------|\n"
            f"| Department | {p1['department'] or 'N/A'} | {p2['department'] or 'N/A'} |\n"
            f"| Total Problems | {p1['total_problems']} | {p2['total_problems']} |\n"
            f"| Hard Solved | {p1['hard_solved']} | {p2['hard_solved']} |\n"
            f"| Current Streak | {p1['current_streak']}d | {p2['current_streak']}d |\n"
            f"| Longest Streak | {p1['longest_streak']}d | {p2['longest_streak']}d |\n"
        )

        winner = p1 if p1["total_problems"] >= p2["total_problems"] else p2
        response += f"\n🏆 **{winner['full_name'] or winner['username']}** leads in total problems solved."

        return {
            "response": response,
            "data": {"students": profiles},
            "suggestions": [
                f"Analyze {p1['username']} in detail",
                f"Analyze {p2['username']} in detail",
            ],
        }

    def _handle_general(self, db, query, college_id, user):
        return {
            "response": (
                "I can help you with:\n\n"
                "• **Top students** — 'Show top 10 placement-ready students'\n"
                "• **Student analysis** — 'Analyze student john_doe'\n"
                "• **Skill search** — 'Find students skilled in FastAPI'\n"
                "• **Department report** — 'Generate AIML department report'\n"
                "• **Placement analysis** — 'Why are placements weak?'\n"
                "• **Startup fit** — 'Which students are suitable for startups?'\n"
                "• **Gap analysis** — 'Show curriculum gaps'\n"
                "• **Inactive students** — 'Show students inactive for 14 days'\n"
                "• **At-risk students** — 'Show risk students'\n"
                "• **Batch report** — 'Show batch 2025 report'\n"
                "• **Contest performance** — 'Show contest ratings'\n"
                "• **GitHub report** — 'Show GitHub adoption'\n"
                "• **Compare students** — 'Compare alice and bob'\n"
                "• **College overview** — 'Show college stats'\n\n"
                "What would you like to know?"
            ),
            "data": None,
            "suggestions": [
                "Show top 10 placement-ready students",
                "Generate department report",
                "Show curriculum gaps",
                "Show at-risk students",
            ],
        }
