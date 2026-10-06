"""
LLM Service — powered by the official OpenRouter Python SDK.
All AI calls in the platform go through this single module.

Install:  pip install openrouter
Docs:     https://openrouter.ai/docs/sdks/python/overview

Required env var:
  OPENROUTER_API_KEY   — get one free at https://openrouter.ai/keys

Optional env var:
  OPENROUTER_MODEL     — model slug (default: meta-llama/llama-3.1-8b-instruct:free)

Recommended free models:
  meta-llama/llama-3.1-8b-instruct:free   — fast, good JSON output  (default)
  meta-llama/llama-3.3-70b-instruct:free  — smarter, slower
  google/gemma-3-27b-it:free              — good reasoning
  mistralai/mistral-7b-instruct:free      — lightweight

Paid models for production:
  anthropic/claude-3.5-sonnet
  openai/gpt-4o-mini
  google/gemini-flash-1.5
"""
import os
import json
import logging
import re
from typing import Dict, List, Optional

logger = logging.getLogger(__name__)

DEFAULT_MODEL = "meta-llama/llama-3.1-8b-instruct:free"
SITE_URL = "https://techfootprint.io"
SITE_NAME = "TechFootPrint"


# ── SDK client factory ─────────────────────────────────────────────────────────

def _api_key() -> Optional[str]:
    # Try process env first (set by pydantic-settings on startup)
    key = os.getenv("OPENROUTER_API_KEY", "").strip()
    if key:
        return key
    # Fallback: read directly from settings (works in test/script context)
    try:
        from shared.config import settings
        k = (settings.openrouter_api_key or "").strip()
        return k if k else None
    except Exception:
        return None


def _model() -> str:
    m = os.getenv("OPENROUTER_MODEL", "").strip()
    if m:
        return m
    try:
        from shared.config import settings
        return (settings.openrouter_model or DEFAULT_MODEL).strip()
    except Exception:
        return DEFAULT_MODEL


def is_llm_available() -> bool:
    """True when OPENROUTER_API_KEY is set."""
    return bool(_api_key())


def _get_client():
    """Return a configured OpenRouter SDK client."""
    from openrouter import OpenRouter
    return OpenRouter(
        api_key=_api_key(),
        http_referer=SITE_URL,
        x_open_router_title=SITE_NAME,
        timeout_ms=45_000,
    )


# ── Core call ──────────────────────────────────────────────────────────────────

def call_llm(
    prompt: str,
    system: str = "",
    max_tokens: int = 1024,
    fallback: str = "",
    model: Optional[str] = None,
) -> str:
    """
    Send a chat completion via the OpenRouter SDK.
    Returns the assistant message text, or `fallback` on any error.
    """
    if not is_llm_available():
        logger.debug("OPENROUTER_API_KEY not set — skipping LLM call")
        return fallback

    # Build messages list using plain dicts (SDK accepts TypedDict-compatible dicts)
    messages: List[Dict] = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})

    try:
        with _get_client() as client:
            response = client.chat.send(
                messages=messages,
                model=model or _model(),
                max_tokens=max_tokens,
                temperature=0.3,
            )
        return response.choices[0].message.content or fallback
    except Exception as e:
        logger.warning("OpenRouter SDK call failed: %s", e)
        return fallback


async def call_llm_async(
    prompt: str,
    system: str = "",
    max_tokens: int = 1024,
    fallback: str = "",
    model: Optional[str] = None,
) -> str:
    """Async version of call_llm using the SDK's async client."""
    if not is_llm_available():
        return fallback

    messages: List[Dict] = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})

    try:
        from openrouter import OpenRouter
        async with OpenRouter(
            api_key=_api_key(),
            http_referer=SITE_URL,
            x_open_router_title=SITE_NAME,
            timeout_ms=45_000,
        ) as client:
            response = await client.chat.send_async(
                messages=messages,
                model=model or _model(),
                max_tokens=max_tokens,
                temperature=0.3,
            )
        return response.choices[0].message.content or fallback
    except Exception as e:
        logger.warning("OpenRouter async SDK call failed: %s", e)
        return fallback


def call_llm_json(
    prompt: str,
    system: str = "",
    fallback: Optional[Dict] = None,
    model: Optional[str] = None,
) -> Dict:
    """
    Call LLM and parse JSON from the response.
    Strips markdown code fences if present.
    """
    raw = call_llm(
        prompt,
        system=(system + "\n\nRespond ONLY with valid JSON. No markdown, no explanation.").strip(),
        max_tokens=2048,
        fallback="{}",
        model=model,
    )

    # Strip ```json ... ``` fences
    raw = re.sub(r"^```(?:json)?\s*", "", raw.strip())
    raw = re.sub(r"\s*```$", "", raw.strip())

    # Extract first {...} block
    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError as e:
            logger.warning("JSON parse failed: %s | raw: %.200s", e, raw)

    return fallback or {}


# ── System prompts ─────────────────────────────────────────────────────────────

SYSTEM_ANALYST = (
    "You are an expert technical recruiter and software engineering analyst "
    "at a top Indian engineering college. You analyze student profiles and provide "
    "actionable, specific, and encouraging feedback. Be concise and data-driven."
)

SYSTEM_CHATBOT = (
    "You are an institutional analytics assistant for a college management system. "
    "You have access to real student data including DSA performance, GitHub activity, "
    "and placement metrics. Provide clear, actionable insights using markdown formatting. "
    "Be specific with numbers and names from the data provided."
)

SYSTEM_RESUME = (
    "You are an expert resume parser. Extract structured information accurately. "
    "Return only valid JSON with no extra text."
)


# ── Domain-specific helpers ────────────────────────────────────────────────────

def analyze_student_profile_with_llm(
    student_data: Dict,
    github_data: Optional[Dict] = None,
    resume_text: Optional[str] = None,
) -> Dict:
    """
    Generate a comprehensive AI analysis of a student profile.
    Combines DSA stats + GitHub projects + resume into structured insights.
    Falls back to rule-based analysis when LLM is unavailable.
    """
    if not is_llm_available():
        return _rule_based_profile_analysis(student_data, github_data)

    analytics = student_data.get("analytics", {})
    scores = student_data.get("scores", {})

    lines = [
        f"Student: {student_data.get('full_name', 'Unknown')}",
        f"Department: {student_data.get('department', 'N/A')}",
        f"Batch Year: {student_data.get('batch_year', 'N/A')}",
        f"Problems Solved: {analytics.get('total_problems_solved', 0)} "
        f"(Easy {analytics.get('easy_solved', 0)} / "
        f"Medium {analytics.get('medium_solved', 0)} / "
        f"Hard {analytics.get('hard_solved', 0)})",
        f"Current Streak: {analytics.get('current_streak', 0)} days",
        f"Employability Score: {scores.get('employability_score', 0)}/100",
        f"Placement Readiness Score: {scores.get('placement_readiness_score', 0)}/100",
    ]

    top_topics = list((analytics.get("topic_distribution") or {}).items())[:8]
    if top_topics:
        lines.append("Top DSA Topics: " + ", ".join(f"{t}({c})" for t, c in top_topics))

    if github_data and not github_data.get("error"):
        repo_analysis = github_data.get("repository_analysis", {})
        maturity = github_data.get("developer_maturity", {})
        lines += [
            f"GitHub Original Repos: {repo_analysis.get('original_repos', 0)}",
            f"GitHub Total Stars: {repo_analysis.get('total_stars', 0)}",
            f"Tech Stack: {', '.join(github_data.get('tech_stack', [])[:8])}",
            f"Developer Maturity Level: {maturity.get('level', 'N/A')} "
            f"(score {maturity.get('score', 0)}/100)",
            f"Commit Count (recent): "
            f"{github_data.get('contribution_analysis', {}).get('commit_count', 0)}",
        ]

    if resume_text:
        lines.append(f"Resume Excerpt: {resume_text[:600]}")

    prompt = (
        "Analyze this student profile and return a JSON object:\n\n"
        + "\n".join(lines)
        + """

Return JSON with exactly these keys:
{
  "overall_assessment": "2-3 sentence summary",
  "strengths": ["strength1", "strength2", "strength3"],
  "improvement_areas": ["area1", "area2", "area3"],
  "suitable_roles": ["role1", "role2", "role3"],
  "interview_tips": ["tip1", "tip2", "tip3"],
  "predicted_package_range": "X-Y LPA",
  "readiness_verdict": "Ready|Partially Ready|Not Ready",
  "action_plan": [
    "action1 (timeframe)",
    "action2 (timeframe)",
    "action3 (timeframe)"
  ]
}"""
    )

    result = call_llm_json(prompt, system=SYSTEM_ANALYST)
    return result if result else _rule_based_profile_analysis(student_data, github_data)


def analyze_resume_with_llm(resume_text: str) -> Dict:
    """Extract structured data from resume text using the OpenRouter SDK."""
    if not is_llm_available() or not resume_text:
        return _rule_based_resume_parse(resume_text or "")

    prompt = (
        "Extract structured information from this resume and return JSON:\n\n"
        + resume_text[:3500]
        + """

Return JSON:
{
  "name": "",
  "email": "",
  "phone": "",
  "skills": [],
  "education": [{"degree": "", "institution": "", "year": "", "cgpa": ""}],
  "experience": [{"company": "", "role": "", "duration": "", "description": ""}],
  "projects": [{"name": "", "tech_stack": [], "description": ""}],
  "certifications": [],
  "achievements": [],
  "github_url": "",
  "linkedin_url": "",
  "summary": "2-3 sentence professional summary"
}"""
    )

    result = call_llm_json(prompt, system=SYSTEM_RESUME)
    return result if result else _rule_based_resume_parse(resume_text)


def match_with_llm(
    student_context: str,
    job_description: str,
    current_match_pct: float,
) -> Dict:
    """Semantic job-candidate matching using the OpenRouter SDK."""
    if not is_llm_available():
        return {}

    prompt = f"""Analyze this job-candidate match and return JSON:

CANDIDATE PROFILE:
{student_context}

JOB DESCRIPTION:
{job_description[:1800]}

Algorithmic match score: {current_match_pct}%

Return JSON:
{{
  "semantic_match_score": <0-100>,
  "cultural_fit_score": <0-100>,
  "growth_potential_score": <0-100>,
  "key_strengths_for_role": ["strength1", "strength2"],
  "critical_gaps": ["gap1", "gap2"],
  "interview_preparation": ["prep1", "prep2", "prep3"],
  "hiring_recommendation": "Strong Yes|Yes|Maybe|No",
  "reasoning": "2-3 sentence explanation"
}}"""

    return call_llm_json(prompt, system=SYSTEM_ANALYST)


def generate_chatbot_response_with_llm(
    query: str,
    context_data: Dict,
    conversation_history: Optional[List[Dict]] = None,
) -> str:
    """
    Generate a natural language chatbot response using real institutional data.
    Uses conversation history for multi-turn context.
    """
    if not is_llm_available():
        return ""

    context_str = json.dumps(context_data, indent=2, default=str)[:3500]

    history_str = ""
    if conversation_history:
        recent = conversation_history[-6:]
        history_str = "\n".join(
            f"{'User' if h['role'] == 'user' else 'Assistant'}: {h['content']}"
            for h in recent
        )

    prompt = f"""User Query: {query}

Real Institutional Data:
{context_str}

{f"Recent Conversation:{chr(10)}{history_str}" if history_str else ""}

Provide a helpful, specific response using the real data above.
Use markdown formatting with **bold** for key numbers and names.
Be concise but comprehensive. Include specific numbers from the data."""

    return call_llm(
        prompt,
        system=SYSTEM_CHATBOT,
        max_tokens=900,
        fallback="",
    )


def analyze_github_with_llm(
    username: str,
    repos: List[Dict],
    contribution_data: Dict,
) -> Dict:
    """
    Use the OpenRouter SDK to generate developer insights from GitHub data.
    """
    if not is_llm_available():
        return {}

    repo_summaries = [
        f"- {r.get('name')}: {r.get('description') or 'No description'} "
        f"[{r.get('language') or 'Unknown'}] ⭐{r.get('stars', 0)}"
        for r in repos[:8]
    ]

    prompt = f"""Analyze this GitHub developer profile and return JSON:

Username: {username}
Repositories:
{chr(10).join(repo_summaries)}

Contribution Stats:
- Commits: {contribution_data.get('commit_count', 0)}
- Pull Requests: {contribution_data.get('pr_count', 0)}
- Active Days: {contribution_data.get('active_days', 0)}
- Consistency Score: {contribution_data.get('consistency_score', 0)}/100

Return JSON:
{{
  "developer_summary": "2-3 sentence assessment",
  "project_quality": "Excellent|Good|Average|Poor",
  "originality_score": <0-100>,
  "engineering_maturity": "Senior|Mid-level|Junior|Beginner",
  "notable_projects": ["project1", "project2"],
  "tech_strengths": ["tech1", "tech2", "tech3"],
  "improvement_suggestions": ["suggestion1", "suggestion2"],
  "industry_readiness": "Ready|Partially Ready|Not Ready"
}}"""

    return call_llm_json(prompt, system=SYSTEM_ANALYST)


# ── Rule-based fallbacks ───────────────────────────────────────────────────────

def _rule_based_profile_analysis(
    student_data: Dict,
    github_data: Optional[Dict],
) -> Dict:
    analytics = student_data.get("analytics", {})
    total = analytics.get("total_problems_solved", 0)
    hard = analytics.get("hard_solved", 0)
    streak = analytics.get("current_streak", 0)

    strengths, improvements, roles = [], [], []

    if total >= 300:
        strengths.append("Strong DSA foundation with 300+ problems solved")
    elif total >= 150:
        strengths.append("Good problem-solving base with 150+ problems")
    else:
        improvements.append(f"Increase problem-solving volume (currently {total}, target 150+)")

    if hard >= 30:
        strengths.append("Excellent hard problem exposure")
    elif hard >= 10:
        strengths.append("Good exposure to challenging problems")
    else:
        improvements.append("Practice more hard-level problems for product company interviews")

    if streak >= 30:
        strengths.append(f"Exceptional consistency with {streak}-day streak")
    elif streak >= 7:
        strengths.append(f"Good coding habit with {streak}-day streak")
    else:
        improvements.append("Build a consistent daily coding habit (target 14+ days)")

    if github_data and not github_data.get("error"):
        tech = github_data.get("tech_stack", [])
        if tech:
            strengths.append(f"Active GitHub presence with {', '.join(tech[:3])} projects")
        else:
            improvements.append("Build more GitHub projects to demonstrate practical skills")

    topics = list((analytics.get("topic_distribution") or {}).keys())
    if any(t in ["machine learning", "deep learning"] for t in topics):
        roles.extend(["Data Scientist", "ML Engineer"])
    if any(t in ["system design", "distributed systems"] for t in topics):
        roles.extend(["Backend Engineer", "Software Architect"])
    if total >= 200:
        roles.extend(["Software Development Engineer", "Full Stack Developer"])
    if not roles:
        roles = ["Junior Developer", "Software Engineer Trainee"]

    if total >= 300 and hard >= 30:
        verdict, package = "Ready", "8-15 LPA"
    elif total >= 150:
        verdict, package = "Partially Ready", "4-8 LPA"
    else:
        verdict, package = "Not Ready", "3-5 LPA"

    return {
        "overall_assessment": (
            f"Student has solved {total} problems ({hard} hard) with a {streak}-day streak. "
            f"{'Strong' if total >= 150 else 'Developing'} placement profile."
        ),
        "strengths": strengths[:3] or ["Enrolled in coding platforms"],
        "improvement_areas": improvements[:3] or ["Continue consistent practice"],
        "suitable_roles": roles[:3],
        "interview_tips": [
            "Practice 2-3 LeetCode problems daily",
            "Focus on system design concepts for senior roles",
            "Build 2-3 full-stack projects with documentation",
        ],
        "predicted_package_range": package,
        "readiness_verdict": verdict,
        "action_plan": [
            f"Solve {max(0, 150 - total)} more problems to reach placement threshold (2 weeks)",
            "Complete LeetCode DP study plan — 30 problems (1 month)",
            "Build 2 full-stack projects with Docker and CI/CD (3 months)",
        ],
    }


def _rule_based_resume_parse(text: str) -> Dict:
    skills = []
    skill_keywords = [
        "python", "java", "javascript", "react", "node", "sql", "mongodb",
        "docker", "kubernetes", "aws", "git", "fastapi", "django", "flask",
        "machine learning", "deep learning", "tensorflow", "pytorch",
        "c++", "golang", "rust", "typescript", "spring", "redis",
    ]
    text_lower = text.lower()
    for skill in skill_keywords:
        if skill in text_lower:
            skills.append(skill)

    email_match = re.search(r'\b[\w.+-]+@[\w-]+\.[a-z]{2,}\b', text)
    phone_match = re.search(r'\b[\d]{10}\b|\+91[\d]{10}', text)
    github_match = re.search(r'github\.com/[\w-]+', text_lower)
    linkedin_match = re.search(r'linkedin\.com/in/[\w-]+', text_lower)

    return {
        "name": "",
        "email": email_match.group() if email_match else "",
        "phone": phone_match.group() if phone_match else "",
        "skills": skills,
        "education": [],
        "experience": [],
        "projects": [],
        "certifications": [],
        "achievements": [],
        "github_url": github_match.group() if github_match else "",
        "linkedin_url": linkedin_match.group() if linkedin_match else "",
        "summary": f"Resume contains {len(skills)} identified technical skills.",
    }
