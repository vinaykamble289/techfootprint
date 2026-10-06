"""
Advanced AI Placement Matching Engine v2
Combines DSA performance + GitHub intelligence + Resume skills + LLM semantic analysis.
"""
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_
import re
import math
import logging

from shared.models import User, Analytics, PlatformAccount, ContestStats, Profile
from services.intelligence.llm_service import match_with_llm, is_llm_available

logger = logging.getLogger(__name__)

# ── Expanded skill taxonomy (50+ skills) ──────────────────────────────────────
SKILL_SYNONYMS: Dict[str, List[str]] = {
    "python": ["python3", "py", "django", "flask", "fastapi", "pandas", "numpy", "scipy"],
    "javascript": ["js", "node", "nodejs", "react", "vue", "angular", "typescript", "ts", "next.js", "express"],
    "java": ["spring", "springboot", "maven", "gradle", "hibernate", "j2ee"],
    "c++": ["cpp", "c plus plus", "stl", "competitive programming"],
    "c": ["c language", "embedded c"],
    "sql": ["mysql", "postgresql", "postgres", "sqlite", "database", "rdbms", "oracle"],
    "nosql": ["mongodb", "redis", "cassandra", "dynamodb", "firebase"],
    "machine learning": ["ml", "deep learning", "dl", "tensorflow", "pytorch", "sklearn", "scikit-learn", "keras", "xgboost"],
    "data science": ["data analysis", "pandas", "numpy", "matplotlib", "seaborn", "jupyter", "statistics"],
    "data structures": ["dsa", "algorithms", "leetcode", "competitive programming", "problem solving"],
    "system design": ["distributed systems", "scalability", "microservices", "architecture", "hld", "lld"],
    "docker": ["containerization", "container", "dockerfile"],
    "kubernetes": ["k8s", "container orchestration", "helm"],
    "devops": ["ci/cd", "jenkins", "github actions", "gitlab ci", "ansible", "terraform"],
    "cloud": ["aws", "azure", "gcp", "google cloud", "cloud computing", "s3", "ec2", "lambda"],
    "git": ["github", "version control", "gitlab", "bitbucket"],
    "rest api": ["api", "restful", "http", "backend", "web services"],
    "graphql": ["graph ql", "apollo"],
    "dynamic programming": ["dp", "memoization", "tabulation"],
    "graphs": ["graph theory", "bfs", "dfs", "shortest path", "dijkstra"],
    "trees": ["binary tree", "bst", "heap", "trie", "segment tree"],
    "arrays": ["array", "list", "vector"],
    "strings": ["string manipulation", "regex", "pattern matching"],
    "sorting": ["merge sort", "quick sort", "heap sort"],
    "binary search": ["binary search", "search algorithms"],
    "recursion": ["recursive", "backtracking"],
    "react": ["reactjs", "react.js", "hooks", "redux", "context api"],
    "android": ["android development", "kotlin", "java android"],
    "ios": ["swift", "objective-c", "xcode"],
    "flutter": ["dart", "flutter development"],
    "linux": ["unix", "bash", "shell scripting", "command line"],
    "networking": ["tcp/ip", "http", "dns", "network protocols"],
    "security": ["cybersecurity", "owasp", "penetration testing", "encryption"],
    "testing": ["unit testing", "pytest", "jest", "selenium", "tdd", "bdd"],
    "agile": ["scrum", "kanban", "sprint", "jira"],
    "communication": ["presentation", "teamwork", "leadership"],
    "nlp": ["natural language processing", "bert", "gpt", "transformers", "text mining"],
    "computer vision": ["opencv", "image processing", "cnn", "object detection"],
    "blockchain": ["ethereum", "solidity", "web3", "smart contracts"],
    "golang": ["go language", "go programming"],
    "rust": ["rust programming", "systems programming"],
    "r": ["r programming", "rstudio", "ggplot"],
    "matlab": ["simulink"],
    "embedded": ["arduino", "raspberry pi", "iot", "embedded systems", "rtos"],
}

CANONICAL_MAP: Dict[str, str] = {}
for canonical, synonyms in SKILL_SYNONYMS.items():
    CANONICAL_MAP[canonical] = canonical
    for syn in synonyms:
        CANONICAL_MAP[syn] = canonical


def _normalize_skill(skill: str) -> str:
    s = skill.lower().strip()
    return CANONICAL_MAP.get(s, s)


def _extract_skills_from_text(text: str) -> List[str]:
    """Extract canonical skills from any text."""
    text_lower = text.lower()
    found = set()

    for term, canonical in CANONICAL_MAP.items():
        pattern = r'\b' + re.escape(term) + r'\b'
        if re.search(pattern, text_lower):
            found.add(canonical)

    # Capitalized tech terms
    for match in re.finditer(r'\b[A-Z][a-zA-Z0-9+#.]*(?:\s[A-Z][a-zA-Z0-9+#.]*)*\b', text):
        term = match.group().lower()
        canonical = CANONICAL_MAP.get(term, term)
        if len(canonical) > 1 and not canonical[0].isdigit():
            found.add(canonical)

    return list(found)


def _skill_coverage(student_skills: List[str], jd_skills: List[str]) -> float:
    if not jd_skills:
        return 0.5
    matched = len(set(student_skills) & set(jd_skills))
    return min(matched / len(jd_skills), 1.0)


class PlacementMatchingEngine:

    @staticmethod
    def match_student_to_jd(
        db: Session,
        user_id: int,
        job_description: str,
        required_skills: Optional[List[str]] = None,
        experience_level: str = "fresher",
        use_llm: bool = True,
    ) -> Dict:
        """
        Advanced multi-signal placement matching:
        1. DSA performance score (35%)
        2. Skill coverage from topics + resume (30%)
        3. GitHub developer maturity (20%)
        4. Resume relevance (15%)
        + LLM semantic enhancement (optional overlay)
        """
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return {"error": "User not found"}

        analytics = db.query(Analytics).filter(Analytics.user_id == user_id).first()
        platform_accounts = db.query(PlatformAccount).filter(
            PlatformAccount.user_id == user_id
        ).all()
        profile = db.query(Profile).filter(Profile.user_id == user_id).first()

        # ── Extract JD skills ──────────────────────────────────────────────────
        jd_skills = _extract_skills_from_text(job_description)
        if required_skills:
            jd_skills.extend([_normalize_skill(s) for s in required_skills])
        jd_skills = list(set(jd_skills))

        # ── Build student skill set (3 sources) ───────────────────────────────
        dsa_skills = PlacementMatchingEngine._skills_from_dsa(analytics)
        resume_skills = list(profile.resume_skills or []) if profile else []
        platform_skills = PlacementMatchingEngine._skills_from_platforms(platform_accounts)

        all_student_skills = list(set(dsa_skills + resume_skills + platform_skills))
        matched_skills = list(set(all_student_skills) & set(jd_skills))
        missing_skills = list(set(jd_skills) - set(all_student_skills))

        # ── Score components ───────────────────────────────────────────────────
        # 1. DSA score
        dsa_score = PlacementMatchingEngine._dsa_score(analytics, experience_level)

        # 2. Skill coverage
        skill_cov = _skill_coverage(all_student_skills, jd_skills)

        # 3. GitHub score (real, not placeholder)
        github_score = PlacementMatchingEngine._github_score(db, user_id, platform_accounts)

        # 4. Resume relevance
        resume_score = PlacementMatchingEngine._resume_score(profile, jd_skills)

        # ── Weighted base match ────────────────────────────────────────────────
        base_match = (
            dsa_score * 0.35
            + skill_cov * 0.30
            + github_score * 0.20
            + resume_score * 0.15
        ) * 100

        # ── LLM semantic enhancement ───────────────────────────────────────────
        llm_insights = {}
        final_match = base_match

        if use_llm and is_llm_available():
            student_context = PlacementMatchingEngine._build_student_context(
                user, analytics, profile, platform_accounts
            )
            llm_insights = match_with_llm(student_context, job_description, base_match)
            if llm_insights.get("semantic_match_score"):
                # Blend algorithmic + semantic (70/30)
                semantic = llm_insights["semantic_match_score"]
                final_match = base_match * 0.70 + semantic * 0.30

        # ── Interview readiness ────────────────────────────────────────────────
        interview_readiness = PlacementMatchingEngine._interview_readiness(
            analytics, profile, final_match
        )

        # ── Learning roadmap ───────────────────────────────────────────────────
        roadmap = PlacementMatchingEngine._generate_roadmap(missing_skills, analytics)

        return {
            "user_id": user_id,
            "username": user.username,
            "full_name": user.full_name,
            "department": user.department,
            "batch_year": user.batch_year,
            "match_percentage": round(final_match, 1),
            "base_match_percentage": round(base_match, 1),
            "confidence_score": round(
                min(len(matched_skills) / max(len(jd_skills), 1) * 100, 100), 1
            ),
            "score_breakdown": {
                "dsa_score": round(dsa_score * 100, 1),
                "skill_coverage": round(skill_cov * 100, 1),
                "github_score": round(github_score * 100, 1),
                "resume_score": round(resume_score * 100, 1),
            },
            "skill_analysis": {
                "matched_skills": matched_skills,
                "missing_skills": missing_skills[:8],
                "dsa_skills": dsa_skills[:10],
                "resume_skills": resume_skills[:10],
                "jd_skills": jd_skills,
                "skill_coverage_pct": round(skill_cov * 100, 1),
            },
            "interview_readiness": interview_readiness,
            "improvement_roadmap": roadmap,
            "llm_insights": llm_insights,
            "recommendation": PlacementMatchingEngine._recommendation(final_match),
            "has_resume": bool(profile and profile.resume_url),
            "has_github": any(pa.platform_name == "github" for pa in platform_accounts),
        }

    @staticmethod
    def rank_candidates(
        db: Session,
        college_id: int,
        job_description: str,
        required_skills: Optional[List[str]] = None,
        batch_year: Optional[int] = None,
        department: Optional[str] = None,
        top_n: int = 20,
    ) -> Dict:
        """Rank all students efficiently with batched DB queries."""
        filters = [
            User.college_id == college_id,
            User.role == "student",
            User.is_active == True,
        ]
        if batch_year:
            filters.append(User.batch_year == batch_year)
        if department:
            filters.append(User.department == department)

        students = db.query(User).filter(and_(*filters)).all()
        if not students:
            return {"total_candidates": 0, "top_candidates": [], "jd_skills": []}

        # Batch-load analytics and profiles
        student_ids = [s.id for s in students]
        analytics_map = {
            a.user_id: a
            for a in db.query(Analytics).filter(Analytics.user_id.in_(student_ids)).all()
        }
        profile_map = {
            p.user_id: p
            for p in db.query(Profile).filter(Profile.user_id.in_(student_ids)).all()
        }
        pa_map: Dict[int, List] = {}
        for pa in db.query(PlatformAccount).filter(
            PlatformAccount.user_id.in_(student_ids)
        ).all():
            pa_map.setdefault(pa.user_id, []).append(pa)

        jd_skills = _extract_skills_from_text(job_description)
        if required_skills:
            jd_skills.extend([_normalize_skill(s) for s in required_skills])
        jd_skills = list(set(jd_skills))

        candidates = []
        for student in students:
            analytics = analytics_map.get(student.id)
            profile = profile_map.get(student.id)
            pas = pa_map.get(student.id, [])

            dsa_skills = PlacementMatchingEngine._skills_from_dsa(analytics)
            resume_skills = list(profile.resume_skills or []) if profile else []
            platform_skills = PlacementMatchingEngine._skills_from_platforms(pas)
            all_skills = list(set(dsa_skills + resume_skills + platform_skills))

            dsa_score = PlacementMatchingEngine._dsa_score(analytics, "fresher")
            skill_cov = _skill_coverage(all_skills, jd_skills)
            github_score = PlacementMatchingEngine._github_score(db, student.id, pas)
            resume_score = PlacementMatchingEngine._resume_score(profile, jd_skills)

            match_pct = (
                dsa_score * 0.35
                + skill_cov * 0.30
                + github_score * 0.20
                + resume_score * 0.15
            ) * 100

            matched = list(set(all_skills) & set(jd_skills))
            missing = list(set(jd_skills) - set(all_skills))

            readiness = PlacementMatchingEngine._interview_readiness(analytics, profile, match_pct)

            candidates.append({
                "user_id": student.id,
                "username": student.username,
                "full_name": student.full_name,
                "department": student.department,
                "batch_year": student.batch_year,
                "match_percentage": round(match_pct, 1),
                "matched_skills": matched[:5],
                "missing_skills": missing[:3],
                "interview_readiness": readiness["level"],
                "recommendation": PlacementMatchingEngine._recommendation(match_pct),
                "has_resume": bool(profile and profile.resume_url),
                "has_github": any(pa.platform_name == "github" for pa in pas),
                "total_problems": analytics.total_problems_solved if analytics else 0,
                "score_breakdown": {
                    "dsa": round(dsa_score * 100, 1),
                    "skills": round(skill_cov * 100, 1),
                    "github": round(github_score * 100, 1),
                    "resume": round(resume_score * 100, 1),
                },
            })

        candidates.sort(key=lambda x: -x["match_percentage"])

        return {
            "total_candidates": len(candidates),
            "top_candidates": candidates[:top_n],
            "jd_skills": jd_skills,
            "filters": {"batch_year": batch_year, "department": department},
            "score_weights": {
                "dsa_performance": "35%",
                "skill_coverage": "30%",
                "github_activity": "20%",
                "resume_relevance": "15%",
            },
        }

    # ── Score components ───────────────────────────────────────────────────────

    @staticmethod
    def _dsa_score(analytics: Optional[Analytics], experience_level: str) -> float:
        if not analytics:
            return 0.0
        total = analytics.total_problems_solved or 0
        hard = analytics.hard_solved or 0
        medium = analytics.medium_solved or 0
        streak = analytics.current_streak or 0

        thresholds = {
            "fresher": {"total": 150, "medium": 50, "hard": 10},
            "junior": {"total": 250, "medium": 100, "hard": 25},
            "mid": {"total": 400, "medium": 150, "hard": 50},
            "senior": {"total": 600, "medium": 200, "hard": 100},
        }
        t = thresholds.get(experience_level, thresholds["fresher"])

        volume = min(total / t["total"], 1.0) * 0.40
        quality = min(medium / t["medium"], 1.0) * 0.35
        hard_q = min(hard / t["hard"], 1.0) * 0.20
        consistency = min(streak / 30, 1.0) * 0.05

        return volume + quality + hard_q + consistency

    @staticmethod
    def _github_score(
        db: Session,
        user_id: int,
        platform_accounts: List[PlatformAccount],
    ) -> float:
        """Real GitHub score from cached analysis or platform account data."""
        # Check for cached GitHub analysis
        from shared.models import GitHubAnalysis
        cached = db.query(GitHubAnalysis).filter(
            GitHubAnalysis.user_id == user_id
        ).order_by(GitHubAnalysis.analyzed_at.desc()).first()

        if cached:
            maturity = cached.developer_maturity_score or 0
            return min(maturity / 100, 1.0)

        # Fallback: check if GitHub is connected
        has_github = any(pa.platform_name == "github" for pa in platform_accounts)
        if has_github:
            # Connected but not analyzed yet — give partial credit
            return 0.35
        return 0.0

    @staticmethod
    def _resume_score(
        profile: Optional[Profile],
        jd_skills: List[str],
    ) -> float:
        """Score based on resume skills matching JD requirements."""
        if not profile or not profile.resume_skills:
            return 0.0

        resume_skills = [_normalize_skill(s) for s in (profile.resume_skills or [])]
        if not resume_skills:
            return 0.0

        coverage = _skill_coverage(resume_skills, jd_skills)

        # Bonus for having a resume at all
        has_resume_bonus = 0.1 if profile.resume_url else 0.0

        return min(coverage * 0.9 + has_resume_bonus, 1.0)

    @staticmethod
    def _skills_from_dsa(analytics: Optional[Analytics]) -> List[str]:
        """Infer skills from DSA performance."""
        if not analytics:
            return []
        skills = set()
        topic_dist = analytics.topic_distribution or {}

        for topic, count in topic_dist.items():
            if count >= 3:
                skills.add(_normalize_skill(topic))

        total = analytics.total_problems_solved or 0
        hard = analytics.hard_solved or 0

        if total >= 50:
            skills.add("data structures")
            skills.add("arrays")
            skills.add("strings")
        if total >= 100:
            skills.add("algorithms")
            skills.add("sorting")
            skills.add("binary search")
        if total >= 200:
            skills.add("dynamic programming")
            skills.add("graphs")
            skills.add("trees")
        if hard >= 10:
            skills.add("dynamic programming")
        if hard >= 25:
            skills.add("system design")

        return list(skills)

    @staticmethod
    def _skills_from_platforms(platform_accounts: List[PlatformAccount]) -> List[str]:
        """Infer skills from connected platforms."""
        skills = set()
        for pa in platform_accounts:
            p = pa.platform_name.lower()
            if p == "github":
                skills.add("git")
            if p in ["leetcode", "codeforces", "codechef", "hackerrank"]:
                skills.add("competitive programming")
                skills.add("data structures")
        return list(skills)

    @staticmethod
    def _interview_readiness(
        analytics: Optional[Analytics],
        profile: Optional[Profile],
        match_pct: float,
    ) -> Dict:
        factors = []
        score = 0

        total = analytics.total_problems_solved if analytics else 0
        hard = analytics.hard_solved if analytics else 0
        streak = analytics.current_streak if analytics else 0

        if total >= 150:
            score += 25
            factors.append("✓ Sufficient DSA volume (150+ problems)")
        else:
            factors.append(f"✗ Need {max(0, 150 - total)} more problems")

        if hard >= 20:
            score += 20
            factors.append("✓ Good hard problem exposure")
        else:
            factors.append(f"✗ Need {max(0, 20 - hard)} more hard problems")

        if streak >= 14:
            score += 15
            factors.append("✓ Consistent coding habit")
        else:
            factors.append("✗ Build a 14-day streak")

        if profile and profile.resume_url:
            score += 20
            factors.append("✓ Resume uploaded")
        else:
            factors.append("✗ Upload your resume")

        if match_pct >= 60:
            score += 20
            factors.append("✓ Strong skill match")
        else:
            factors.append("✗ Skill gap with requirements")

        level = "Ready" if score >= 75 else "Partially Ready" if score >= 45 else "Not Ready"
        return {"level": level, "score": score, "factors": factors}

    @staticmethod
    def _generate_roadmap(missing_skills: List[str], analytics: Optional[Analytics]) -> List[Dict]:
        resources = {
            "python": "freeCodeCamp Python Course or CS50P",
            "javascript": "JavaScript.info — The Modern JavaScript Tutorial",
            "sql": "SQLZoo + LeetCode Database problems",
            "system design": "Grokking System Design Interview (Educative)",
            "machine learning": "Andrew Ng's ML Specialization (Coursera)",
            "docker": "Docker official docs + Play with Docker",
            "dynamic programming": "LeetCode DP Study Plan (30 problems)",
            "graphs": "LeetCode Graph Study Plan + CLRS Ch.22-25",
            "trees": "LeetCode Tree Study Plan",
            "react": "React official docs + build 2 projects",
            "cloud": "AWS Cloud Practitioner free course",
            "devops": "GitHub Actions docs + build a CI/CD pipeline",
            "data structures": "LeetCode 75 Study Plan",
            "algorithms": "Introduction to Algorithms (CLRS) + LeetCode",
        }
        return [
            {
                "skill": skill,
                "priority": "high" if skill in ["data structures", "python", "sql", "algorithms"] else "medium",
                "estimated_time": "2-4 weeks",
                "resource": resources.get(skill, f"Search '{skill} tutorial' on YouTube/Coursera"),
            }
            for skill in missing_skills[:6]
        ]

    @staticmethod
    def _recommendation(match_pct: float) -> str:
        if match_pct >= 80:
            return "Strongly Recommended"
        elif match_pct >= 65:
            return "Recommended"
        elif match_pct >= 45:
            return "Consider with Training"
        elif match_pct >= 25:
            return "Needs Significant Preparation"
        return "Not Ready Yet"

    @staticmethod
    def _build_student_context(
        user: User,
        analytics: Optional[Analytics],
        profile: Optional[Profile],
        platform_accounts: List[PlatformAccount],
    ) -> str:
        parts = [
            f"Name: {user.full_name or user.username}",
            f"Department: {user.department or 'N/A'}",
            f"Batch: {user.batch_year or 'N/A'}",
        ]
        if analytics:
            parts.extend([
                f"Problems Solved: {analytics.total_problems_solved} (E:{analytics.easy_solved} M:{analytics.medium_solved} H:{analytics.hard_solved})",
                f"Streak: {analytics.current_streak} days",
                f"Top Topics: {', '.join(list((analytics.topic_distribution or {}).keys())[:6])}",
            ])
        if profile:
            if profile.resume_skills:
                parts.append(f"Resume Skills: {', '.join(profile.resume_skills[:10])}")
            if profile.cgpa:
                parts.append(f"CGPA: {profile.cgpa}")
            if profile.ai_suitable_roles:
                parts.append(f"AI-Suggested Roles: {', '.join(profile.ai_suitable_roles[:3])}")
        platforms = [pa.platform_name for pa in platform_accounts]
        if platforms:
            parts.append(f"Connected Platforms: {', '.join(platforms)}")
        return "\n".join(parts)
