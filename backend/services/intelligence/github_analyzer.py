"""
GitHub Developer Intelligence Engine
Analyzes GitHub repositories and activity to generate developer maturity scores,
engineering discipline metrics, and LLM-powered project insights.
"""
import asyncio
import httpx
import re
from typing import Dict, List, Optional, Tuple
from datetime import datetime, timedelta
import math


# ── Constants ──────────────────────────────────────────────────────────────────
GITHUB_API_BASE = "https://api.github.com"

TECH_STACK_PATTERNS = {
    "Python": [r"\.py$", r"requirements\.txt", r"Pipfile", r"pyproject\.toml"],
    "JavaScript": [r"\.js$", r"package\.json", r"\.jsx$"],
    "TypeScript": [r"\.ts$", r"\.tsx$", r"tsconfig\.json"],
    "Java": [r"\.java$", r"pom\.xml", r"build\.gradle"],
    "C++": [r"\.cpp$", r"\.cc$", r"CMakeLists\.txt"],
    "Go": [r"\.go$", r"go\.mod"],
    "Rust": [r"\.rs$", r"Cargo\.toml"],
    "Docker": [r"Dockerfile", r"docker-compose\.yml"],
    "Kubernetes": [r"\.yaml$", r"k8s/", r"helm/"],
    "React": [r"react", r"\.jsx$", r"\.tsx$"],
    "FastAPI": [r"fastapi", r"uvicorn"],
    "Django": [r"django", r"manage\.py"],
    "CI/CD": [r"\.github/workflows", r"\.gitlab-ci\.yml", r"Jenkinsfile"],
}

QUALITY_INDICATORS = {
    "has_readme": 5,
    "has_tests": 15,
    "has_ci_cd": 15,
    "has_docker": 10,
    "has_license": 5,
    "has_contributing": 5,
    "has_issues": 5,
    "has_wiki": 5,
    "multiple_contributors": 10,
    "recent_commits": 10,
    "good_commit_messages": 15,
}


class GitHubAnalyzer:
    """
    Analyzes a GitHub profile and repositories to produce developer intelligence.
    Uses GitHub REST API v3 with optional token for higher rate limits.
    """

    def __init__(self, token: Optional[str] = None):
        self.headers = {
            "Accept": "application/vnd.github.v3+json",
            "User-Agent": "TechFootPrint-Intelligence/1.0",
        }
        if token:
            self.headers["Authorization"] = f"token {token}"

    async def analyze_profile(self, username: str) -> Dict:
        """
        Full profile analysis: repos, commits, contributions, scores.
        Returns a comprehensive developer intelligence report.
        """
        async with httpx.AsyncClient(headers=self.headers, timeout=30.0) as client:
            # Fetch in parallel
            user_task = self._fetch_user(client, username)
            repos_task = self._fetch_repos(client, username)
            events_task = self._fetch_events(client, username)

            user_data, repos_data, events_data = await asyncio.gather(
                user_task, repos_task, events_task, return_exceptions=True
            )

        if isinstance(user_data, Exception):
            return {"error": f"GitHub user not found: {username}", "username": username}

        repos = repos_data if not isinstance(repos_data, Exception) else []
        events = events_data if not isinstance(events_data, Exception) else []

        # Analyze components
        contribution_analysis = self._analyze_contributions(events)
        repo_analysis = self._analyze_repositories(repos)
        tech_stack = self._detect_tech_stack(repos)
        engineering_scores = self._compute_engineering_scores(
            user_data, repos, events, contribution_analysis
        )
        developer_maturity = self._compute_developer_maturity(
            repos, events, engineering_scores
        )

        return {
            "username": username,
            "profile": {
                "name": user_data.get("name"),
                "bio": user_data.get("bio"),
                "public_repos": user_data.get("public_repos", 0),
                "followers": user_data.get("followers", 0),
                "following": user_data.get("following", 0),
                "created_at": user_data.get("created_at"),
                "avatar_url": user_data.get("avatar_url"),
            },
            "contribution_analysis": contribution_analysis,
            "repository_analysis": repo_analysis,
            "tech_stack": tech_stack,
            "engineering_scores": engineering_scores,
            "developer_maturity": developer_maturity,
            "top_repositories": self._get_top_repos(repos),
            "analyzed_at": datetime.utcnow().isoformat(),
        }

    # ── API Fetchers ───────────────────────────────────────────────────────────

    async def _fetch_user(self, client: httpx.AsyncClient, username: str) -> Dict:
        resp = await client.get(f"{GITHUB_API_BASE}/users/{username}")
        resp.raise_for_status()
        return resp.json()

    async def _fetch_repos(
        self, client: httpx.AsyncClient, username: str, per_page: int = 100
    ) -> List[Dict]:
        resp = await client.get(
            f"{GITHUB_API_BASE}/users/{username}/repos",
            params={"per_page": per_page, "sort": "updated", "type": "owner"},
        )
        if resp.status_code != 200:
            return []
        return resp.json()

    async def _fetch_events(
        self, client: httpx.AsyncClient, username: str, per_page: int = 100
    ) -> List[Dict]:
        resp = await client.get(
            f"{GITHUB_API_BASE}/users/{username}/events/public",
            params={"per_page": per_page},
        )
        if resp.status_code != 200:
            return []
        return resp.json()

    # ── Contribution Analysis ──────────────────────────────────────────────────

    def _analyze_contributions(self, events: List[Dict]) -> Dict:
        if not events:
            return {
                "total_events": 0,
                "commit_count": 0,
                "pr_count": 0,
                "issue_count": 0,
                "review_count": 0,
                "active_days": 0,
                "consistency_score": 0.0,
                "commit_frequency": "inactive",
            }

        event_types = {}
        commit_count = 0
        active_dates = set()

        for event in events:
            etype = event.get("type", "")
            event_types[etype] = event_types.get(etype, 0) + 1

            if etype == "PushEvent":
                payload = event.get("payload", {})
                commit_count += len(payload.get("commits", []))

            created = event.get("created_at", "")
            if created:
                try:
                    dt = datetime.fromisoformat(created.replace("Z", "+00:00"))
                    active_dates.add(dt.date())
                except Exception:
                    pass

        active_days = len(active_dates)
        pr_count = event_types.get("PullRequestEvent", 0)
        issue_count = event_types.get("IssuesEvent", 0)
        review_count = event_types.get("PullRequestReviewEvent", 0)

        # Consistency: active days in last 30 days
        thirty_ago = datetime.utcnow().date() - timedelta(days=30)
        recent_active = sum(1 for d in active_dates if d >= thirty_ago)
        consistency_score = min(recent_active / 20 * 100, 100)

        if commit_count >= 100:
            frequency = "very_active"
        elif commit_count >= 30:
            frequency = "active"
        elif commit_count >= 10:
            frequency = "moderate"
        else:
            frequency = "low"

        return {
            "total_events": len(events),
            "commit_count": commit_count,
            "pr_count": pr_count,
            "issue_count": issue_count,
            "review_count": review_count,
            "active_days": active_days,
            "recent_active_days": recent_active,
            "consistency_score": round(consistency_score, 1),
            "commit_frequency": frequency,
        }

    # ── Repository Analysis ────────────────────────────────────────────────────

    def _analyze_repositories(self, repos: List[Dict]) -> Dict:
        if not repos:
            return {
                "total_repos": 0,
                "original_repos": 0,
                "forked_repos": 0,
                "total_stars": 0,
                "total_forks": 0,
                "avg_repo_size": 0,
                "languages": {},
                "quality_score": 0.0,
            }

        original = [r for r in repos if not r.get("fork", False)]
        forked = [r for r in repos if r.get("fork", False)]

        total_stars = sum(r.get("stargazers_count", 0) for r in repos)
        total_forks = sum(r.get("forks_count", 0) for r in repos)
        avg_size = sum(r.get("size", 0) for r in repos) / len(repos) if repos else 0

        # Language distribution
        languages: Dict[str, int] = {}
        for repo in repos:
            lang = repo.get("language")
            if lang:
                languages[lang] = languages.get(lang, 0) + 1

        # Quality indicators
        quality_points = 0
        max_points = 0
        for indicator, weight in QUALITY_INDICATORS.items():
            max_points += weight
            if indicator == "has_readme":
                if any(r.get("description") for r in original[:5]):
                    quality_points += weight
            elif indicator == "recent_commits":
                recent = [
                    r for r in repos
                    if r.get("pushed_at") and
                    datetime.fromisoformat(
                        r["pushed_at"].replace("Z", "+00:00")
                    ).replace(tzinfo=None) > datetime.utcnow() - timedelta(days=90)
                ]
                if recent:
                    quality_points += weight

        quality_score = (quality_points / max_points * 100) if max_points > 0 else 0

        return {
            "total_repos": len(repos),
            "original_repos": len(original),
            "forked_repos": len(forked),
            "total_stars": total_stars,
            "total_forks": total_forks,
            "avg_repo_size_kb": round(avg_size, 1),
            "languages": languages,
            "quality_score": round(quality_score, 1),
        }

    # ── Tech Stack Detection ───────────────────────────────────────────────────

    def _detect_tech_stack(self, repos: List[Dict]) -> List[str]:
        detected = set()
        for repo in repos:
            lang = repo.get("language", "")
            if lang:
                detected.add(lang)

            # Check repo name/description for framework hints
            name = (repo.get("name", "") + " " + (repo.get("description") or "")).lower()
            for tech, patterns in TECH_STACK_PATTERNS.items():
                for pattern in patterns:
                    if re.search(pattern.lower().replace(r"\.py$", "python"), name):
                        detected.add(tech)
                        break

        return sorted(detected)

    # ── Engineering Scores ─────────────────────────────────────────────────────

    def _compute_engineering_scores(
        self,
        user_data: Dict,
        repos: List[Dict],
        events: List[Dict],
        contribution_analysis: Dict,
    ) -> Dict:
        original_repos = [r for r in repos if not r.get("fork", False)]

        # Code quality score (based on repo indicators)
        code_quality = 0.0
        if original_repos:
            has_desc = sum(1 for r in original_repos if r.get("description")) / len(original_repos)
            has_topics = sum(1 for r in original_repos if r.get("topics")) / len(original_repos)
            code_quality = min((has_desc * 50 + has_topics * 50), 100)

        # Collaboration score
        pr_count = contribution_analysis.get("pr_count", 0)
        review_count = contribution_analysis.get("review_count", 0)
        issue_count = contribution_analysis.get("issue_count", 0)
        collab_score = min((pr_count * 5 + review_count * 8 + issue_count * 3), 100)

        # Innovation score (original repos with stars)
        starred_original = sum(
            1 for r in original_repos if r.get("stargazers_count", 0) > 0
        )
        innovation_score = min(
            (len(original_repos) * 5 + starred_original * 15), 100
        )

        # Production readiness (Docker, CI/CD, tests indicators)
        prod_indicators = 0
        for repo in original_repos[:10]:
            name = (repo.get("name", "") + " " + (repo.get("description") or "")).lower()
            if any(kw in name for kw in ["docker", "deploy", "production", "api", "service"]):
                prod_indicators += 1
        prod_readiness = min(prod_indicators * 15, 100)

        # Engineering discipline (commit frequency + consistency)
        consistency = contribution_analysis.get("consistency_score", 0)
        commit_count = contribution_analysis.get("commit_count", 0)
        discipline_score = min(
            consistency * 0.5 + min(commit_count / 100 * 50, 50), 100
        )

        return {
            "code_quality_score": round(code_quality, 1),
            "collaboration_score": round(collab_score, 1),
            "innovation_score": round(innovation_score, 1),
            "production_readiness_score": round(prod_readiness, 1),
            "engineering_discipline_score": round(discipline_score, 1),
        }

    # ── Developer Maturity ─────────────────────────────────────────────────────

    def _compute_developer_maturity(
        self,
        repos: List[Dict],
        events: List[Dict],
        engineering_scores: Dict,
    ) -> Dict:
        scores = engineering_scores

        # Weighted maturity score
        maturity_score = (
            scores["code_quality_score"] * 0.25
            + scores["collaboration_score"] * 0.20
            + scores["innovation_score"] * 0.20
            + scores["production_readiness_score"] * 0.20
            + scores["engineering_discipline_score"] * 0.15
        )

        if maturity_score >= 75:
            level = "Senior"
        elif maturity_score >= 55:
            level = "Mid-level"
        elif maturity_score >= 35:
            level = "Junior"
        else:
            level = "Beginner"

        return {
            "score": round(maturity_score, 1),
            "level": level,
            "breakdown": scores,
        }

    # ── Top Repos ──────────────────────────────────────────────────────────────

    def _get_top_repos(self, repos: List[Dict]) -> List[Dict]:
        original = [r for r in repos if not r.get("fork", False)]
        sorted_repos = sorted(
            original,
            key=lambda r: (
                r.get("stargazers_count", 0) * 3
                + r.get("forks_count", 0) * 2
                + (1 if r.get("description") else 0)
            ),
            reverse=True,
        )

        return [
            {
                "name": r.get("name"),
                "description": r.get("description"),
                "language": r.get("language"),
                "stars": r.get("stargazers_count", 0),
                "forks": r.get("forks_count", 0),
                "url": r.get("html_url"),
                "updated_at": r.get("updated_at"),
                "topics": r.get("topics", []),
            }
            for r in sorted_repos[:6]
        ]


# ── LLM-based project analysis (provider-agnostic) ────────────────────────────

class LLMProjectAnalyzer:
    """
    Uses an LLM to analyze README content and generate project insights.
    Provider-agnostic: works with OpenAI, Gemini, or Ollama via abstraction.
    """

    def __init__(self, llm_client=None):
        self.llm = llm_client  # Injected LLM client

    def analyze_readme(self, readme_content: str, repo_name: str) -> Dict:
        """
        Analyze a README to extract project quality signals.
        Falls back to heuristic analysis if LLM is unavailable.
        """
        if self.llm:
            return self._llm_analysis(readme_content, repo_name)
        return self._heuristic_analysis(readme_content, repo_name)

    def _heuristic_analysis(self, readme: str, repo_name: str) -> Dict:
        """Rule-based README quality analysis."""
        if not readme:
            return {
                "quality_score": 0,
                "has_description": False,
                "has_installation": False,
                "has_usage": False,
                "has_architecture": False,
                "has_contributing": False,
                "estimated_complexity": "unknown",
                "summary": "No README found.",
            }

        readme_lower = readme.lower()
        word_count = len(readme.split())

        has_description = any(
            kw in readme_lower for kw in ["overview", "about", "description", "introduction"]
        )
        has_installation = any(
            kw in readme_lower for kw in ["install", "setup", "getting started", "requirements"]
        )
        has_usage = any(
            kw in readme_lower for kw in ["usage", "how to use", "example", "demo"]
        )
        has_architecture = any(
            kw in readme_lower for kw in ["architecture", "design", "structure", "diagram"]
        )
        has_contributing = any(
            kw in readme_lower for kw in ["contributing", "contribution", "pull request"]
        )

        score = (
            (20 if has_description else 0)
            + (20 if has_installation else 0)
            + (20 if has_usage else 0)
            + (20 if has_architecture else 0)
            + (10 if has_contributing else 0)
            + min(word_count / 500 * 10, 10)
        )

        if word_count > 500:
            complexity = "complex"
        elif word_count > 200:
            complexity = "moderate"
        else:
            complexity = "simple"

        return {
            "quality_score": round(score, 1),
            "has_description": has_description,
            "has_installation": has_installation,
            "has_usage": has_usage,
            "has_architecture": has_architecture,
            "has_contributing": has_contributing,
            "word_count": word_count,
            "estimated_complexity": complexity,
            "summary": f"README analysis for {repo_name}: {word_count} words, quality score {score:.0f}/100.",
        }

    def _llm_analysis(self, readme: str, repo_name: str) -> Dict:
        """LLM-powered analysis (placeholder for actual LLM integration)."""
        # This would call self.llm with a structured prompt
        # For now, fall back to heuristic
        return self._heuristic_analysis(readme, repo_name)
