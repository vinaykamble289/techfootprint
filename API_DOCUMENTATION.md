# API Documentation

**Base URL:** `http://localhost:8000`  
**Interactive docs:** `http://localhost:8000/docs` (Swagger UI) · `http://localhost:8000/redoc`  
**Version:** 3.0.0

All protected endpoints require `Authorization: Bearer <token>` unless noted otherwise.

---

## Table of Contents

1. [System](#1-system)
2. [Authentication](#2-authentication)
3. [Users / Profile](#3-users--profile)
4. [Platforms](#4-platforms)
5. [Analytics](#5-analytics)
6. [Dashboard](#6-dashboard)
7. [Submissions](#7-submissions)
8. [Discussions](#8-discussions)
9. [Suggestions (AI Recommendations)](#9-suggestions-ai-recommendations)
10. [Portfolio](#10-portfolio)
11. [Mentoring](#11-mentoring)
12. [Faculty — Student Management](#12-faculty--student-management)
13. [College](#13-college)
14. [Management Analytics](#14-management-analytics)
15. [Intelligence](#15-intelligence)
16. [Chat](#16-chat)
17. [Admin (Super Admin)](#17-admin-super-admin)
18. [Error Responses](#18-error-responses)

---

## 1. System

### Health Check
```http
GET /health
```
No auth required.

Response:
```json
{ "status": "healthy", "version": "3.0.0" }
```

### Root Info
```http
GET /
```
Response:
```json
{
  "name": "TechFootPrint Intelligence Platform",
  "version": "3.0.0",
  "docs": "/docs",
  "status": "operational"
}
```

---

## 2. Authentication

### Login
```http
POST /auth/login
Content-Type: application/x-www-form-urlencoded

username=johndoe&password=securepass123
```
Response:
```json
{ "access_token": "eyJ0eXAiOiJKV1QiLCJhbGc...", "token_type": "bearer" }
```

### Get Current User
```http
GET /auth/me
Authorization: Bearer {token}
```
Response: `UserWithRoleResponse` — includes `id`, `username`, `email`, `full_name`, `role`, `college_id`, `department`, `batch_year`, `is_active`, `is_first_login`.

### Change Password
```http
POST /auth/change-password
Authorization: Bearer {token}
Content-Type: application/json

{
  "current_password": "oldpass",
  "new_password": "newpass123"
}
```
- Minimum 8 characters for `new_password`.
- Also clears the `is_first_login` flag.

Response: `{ "message": "Password changed successfully" }`

> **Note:** `/auth/register` exists in the codebase but is not exposed via the frontend. All user accounts are created by super admins or faculty. The endpoint remains for potential programmatic use.

---

## 3. Users / Profile

### Get My Profile
```http
GET /users/profile
Authorization: Bearer {token}
```
Auto-creates a profile on first access using the user's username as the portfolio slug.

Response: `ProfileResponse` — `user_id`, `bio`, `location`, `website`, `github_username`, `linkedin_url`, `avatar_url`, `portfolio_slug`, `is_public`.

### Update My Profile
```http
PUT /users/profile
Authorization: Bearer {token}
Content-Type: application/json

{
  "bio": "Software Engineer",
  "location": "Bengaluru",
  "website": "https://example.com",
  "github_username": "johndoe",
  "linkedin_url": "https://linkedin.com/in/johndoe",
  "is_public": true
}
```
All fields are optional (partial update supported).

---

## 4. Platforms

Supported platforms: `leetcode`, `codeforces`, `codechef`, `hackerrank`, `geeksforgeeks`, `github`.

### List Available Platforms
```http
GET /platforms/available
```
No auth required.

Response: `{ "platforms": ["leetcode", "codeforces", "codechef", "hackerrank", "geeksforgeeks", "github"] }`

### Connect Platform
```http
POST /platforms/connect
Authorization: Bearer {token}
Content-Type: application/json

{
  "platform_name": "leetcode",
  "platform_username": "your_username"
}
```
Triggers a background sync immediately after connecting.

Response: `PlatformAccountResponse`

### List Connected Platforms
```http
GET /platforms/connected
Authorization: Bearer {token}
```
Response: `PlatformAccountResponse[]`

### Get Problems for a Platform
```http
GET /platforms/{platform_id}/problems
Authorization: Bearer {token}
```
Returns all solved problems for the given platform account, ordered by `solved_at` descending.

### Get Submissions for a Problem
```http
GET /platforms/{platform_id}/problems/{problem_id}/submissions
Authorization: Bearer {token}
```
Response:
```json
{
  "problem": {
    "id": 1,
    "title": "Two Sum",
    "difficulty": "Easy",
    "topics": ["Array", "Hash Table"],
    "solved_at": "2024-03-07T10:30:00"
  },
  "submissions": [
    {
      "submission_id": "12345",
      "status": "accepted",
      "language": "Python3",
      "runtime": "52 ms",
      "memory": "14.2 MB",
      "submitted_at": "2024-03-07T10:30:00",
      "code": "..."
    }
  ]
}
```

### Sync Platform
```http
POST /platforms/sync/{platform_id}
Authorization: Bearer {token}
```
Triggers a background re-sync. Response: `{ "message": "Sync initiated", "platform": "leetcode" }`

### Disconnect Platform
```http
DELETE /platforms/{platform_id}
Authorization: Bearer {token}
```
Response: `{ "message": "Platform disconnected" }`

---

## 5. Analytics

### Get Analytics
```http
GET /analytics/
Authorization: Bearer {token}
```
Response (`AnalyticsResponse`):
```json
{
  "total_problems_solved": 150,
  "easy_solved": 50,
  "medium_solved": 75,
  "hard_solved": 25,
  "current_streak": 7,
  "longest_streak": 30,
  "topic_distribution": { "arrays": 40, "dynamic-programming": 25 },
  "platform_distribution": { "leetcode": 100, "codeforces": 50 }
}
```

### Recalculate Analytics
```http
POST /analytics/recalculate
Authorization: Bearer {token}
```
Response: `{ "message": "Analytics recalculated", "total_problems": 150 }`

### Get Activity Heatmap
```http
GET /analytics/heatmap?days=365
Authorization: Bearer {token}
```
`days` defaults to 365. Response: `{ "heatmap": { "2024-03-07": 3, ... } }`

---

## 6. Dashboard

Comprehensive aggregated data endpoints — each returns a single merged object.

### Student Overview
```http
GET /dashboard/student/overview
Authorization: Bearer {token}
```
Returns a merged object with platform stats, recent activity, streak data, and topic breakdown.

### Student Activity
```http
GET /dashboard/student/activity?days=30
Authorization: Bearer {token}
```
`days` defaults to 30.

### Student Heatmap
```http
GET /dashboard/student/heatmap?days=365
Authorization: Bearer {token}
```

### Student Streak
```http
GET /dashboard/student/streak
Authorization: Bearer {token}
```

### Faculty Overview
```http
GET /dashboard/faculty/overview
Authorization: Bearer {token}
```
Roles: faculty, dept_admin, management, super_admin.

### Faculty — Get Student Details
```http
GET /dashboard/faculty/student/{student_id}
Authorization: Bearer {token}
```
Roles: faculty, dept_admin, management, super_admin.

### Management Overview
```http
GET /dashboard/management/overview
Authorization: Bearer {token}
```
Roles: dept_admin, management, super_admin.

### Batch Details
```http
GET /dashboard/management/batch/{batch_year}
Authorization: Bearer {token}
```

### Department Details
```http
GET /dashboard/management/department/{department}
Authorization: Bearer {token}
```

### College KPIs
```http
GET /dashboard/management/kpis
Authorization: Bearer {token}
```

### Management Scoreboard
```http
GET /dashboard/management/scoreboard
Authorization: Bearer {token}
```

### Risk Report
```http
GET /dashboard/management/risk-report
Authorization: Bearer {token}
```

### Contest Report
```http
GET /dashboard/management/contest-report
Authorization: Bearer {token}
```

### GitHub Report
```http
GET /dashboard/management/github-report
Authorization: Bearer {token}
```

### Monthly Progress
```http
GET /dashboard/management/monthly-progress
Authorization: Bearer {token}
```

### Skill Matrix
```http
GET /dashboard/management/skill-matrix
Authorization: Bearer {token}
```

### Placement Forecast
```http
GET /dashboard/management/placement-forecast
Authorization: Bearer {token}
```

### Student Submissions Overview
```http
GET /dashboard/student/submissions
Authorization: Bearer {token}
```

### Student Discussions Overview
```http
GET /dashboard/student/discussions
Authorization: Bearer {token}
```

### Log Activity
```http
POST /dashboard/activity/log
Authorization: Bearer {token}
```

---

## 7. Submissions

### List Submissions (with filters)
```http
GET /api/submissions?platform=leetcode&difficulty=Medium&status=accepted&search=two+sum&skip=0&limit=20
Authorization: Bearer {token}
```

Query params (all optional):

| Param | Type | Description |
|---|---|---|
| `platform` | string | Filter by platform name |
| `difficulty` | string | `Easy`, `Medium`, `Hard` |
| `status` | string | e.g. `accepted`, `wrong_answer` |
| `date_from` | ISO datetime | Filter from date |
| `date_to` | ISO datetime | Filter to date |
| `search` | string | Search problem title |
| `skip` | int | Pagination offset (default: 0) |
| `limit` | int | Page size (default: 20, max: 100) |

### Submission Stats
```http
GET /api/submissions/stats?days=30
Authorization: Bearer {token}
```
`days` range: 1–365. Returns counts grouped by status, platform, and difficulty.

### Problem Submissions
```http
GET /api/submissions/problem/{platform}/{problem_id}
Authorization: Bearer {token}
```
Response: `{ "submissions": [...] }`

### Platform Summary
```http
GET /api/submissions/platforms/summary
Authorization: Bearer {token}
```

---

## 8. Discussions

### Create Discussion
```http
POST /api/discussions
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "How to approach DP problems?",
  "content": "I'm struggling with...",
  "problem_stat_id": 42,
  "tags": ["dynamic-programming", "help"]
}
```
`problem_stat_id` is optional — links discussion to a specific solved problem.

Response: `{ "success": true, "discussion_id": 7 }`

### List Discussions
```http
GET /api/discussions?search=dp&tags=dynamic-programming&sort_by=recent&skip=0&limit=20
Authorization: Bearer {token}
```

Query params (all optional):

| Param | Type | Values |
|---|---|---|
| `search` | string | Full-text search on title/content |
| `tags` | string | Comma-separated tag filter |
| `problem_stat_id` | int | Filter by linked problem |
| `user_id` | int | Filter by author |
| `is_solved` | bool | Filter by solved status |
| `sort_by` | string | `recent` (default), `popular`, `replies` |
| `skip` / `limit` | int | Pagination |

Response: `{ "discussions": [...], "page": 1, "limit": 20 }`

### My Discussions
```http
GET /api/discussions/my/posts?skip=0&limit=20
Authorization: Bearer {token}
```

### Get Discussion Detail
```http
GET /api/discussions/{discussion_id}
Authorization: Bearer {token}
```
Returns discussion + all replies with vote counts.

### Update Discussion
```http
PUT /api/discussions/{discussion_id}
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "Updated title",
  "content": "Updated content",
  "tags": ["arrays"],
  "is_solved": true
}
```
Only the owner can update.

### Delete Discussion
```http
DELETE /api/discussions/{discussion_id}
Authorization: Bearer {token}
```

### Add Reply
```http
POST /api/discussions/{discussion_id}/replies
Authorization: Bearer {token}
Content-Type: application/json

{
  "content": "Here's how I approached it...",
  "is_solution": false
}
```
Response: `{ "success": true, "reply_id": 12 }`

### Vote on Discussion
```http
POST /api/discussions/{discussion_id}/vote
Authorization: Bearer {token}
Content-Type: application/json

{ "vote_type": "upvote" }
```
`vote_type`: `upvote` or `downvote`. Toggles if already voted.

### Vote on Reply
```http
POST /api/discussions/replies/{reply_id}/vote
Authorization: Bearer {token}
Content-Type: application/json

{ "vote_type": "upvote" }
```

---

## 9. Suggestions (AI Recommendations)

Powered by a Transformer-based deep learning recommender (1.6M parameters) with automatic fallback to a rule-based system.

### Get Recommendations
```http
GET /api/suggestions?use_dl=true&strategy=balanced&n=10
Authorization: Bearer {token}
```

Query params:

| Param | Type | Default | Description |
|---|---|---|---|
| `use_dl` | bool | `true` | Use DL engine; `false` forces rule-based |
| `strategy` | string | `balanced` | `balanced`, `exploit` (safe difficulty), `explore` (new topics) |
| `n` | int | `10` | Number of recommendations (max: 50) |

Response includes a `source` field: `"dl"` or `"rule_based"`.

```json
{
  "recommendations": [
    {
      "problem_id": "two-sum",
      "title": "Two Sum",
      "difficulty": "Easy",
      "topics": ["Array", "Hash Table"],
      "platform": "leetcode",
      "url": "https://leetcode.com/problems/two-sum/",
      "reason": "Foundational array problem matching your topic gaps",
      "confidence": 0.87
    }
  ],
  "source": "dl",
  "strategy": "balanced",
  "total": 10
}
```

### Skill Analysis
```http
GET /api/suggestions/skill-analysis
Authorization: Bearer {token}
```
Returns topic coverage, identified gaps, and improvement areas.

### Submit Feedback (triggers online learning)
```http
POST /api/suggestions/feedback
Authorization: Bearer {token}
Content-Type: application/json

{
  "problem_id": "two-sum",
  "solved": true,
  "helpful": true
}
```
Feedback is stored and triggers one gradient step in the online learner — the model adapts to this user's preferences.

### DL vs Rule-Based Benchmark
```http
GET /api/suggestions/dl-benchmark
Authorization: Bearer {token}
```
Returns a side-by-side comparison of recommendations from both systems.

### Attention Weight Visualization
```http
GET /api/suggestions/dl-attention/{problem_id}
Authorization: Bearer {token}
```
Returns the Transformer's attention weights for a specific problem — useful for explainability.

### Batch Placement Readiness
```http
GET /api/suggestions/batch-readiness
Authorization: Bearer {token}
```
Returns placement readiness scores based on solved problem patterns.

---

## 10. Portfolio

### Get Public Portfolio
```http
GET /portfolio/{portfolio_slug}
```
No auth required. Returns the public portfolio for the given slug.

Response:
```json
{
  "profile": {
    "username": "johndoe",
    "full_name": "John Doe",
    "bio": "Software Engineer",
    "avatar_url": "https://...",
    "location": "Bengaluru",
    "website": "https://example.com",
    "github_username": "johndoe",
    "linkedin_url": "https://linkedin.com/in/johndoe"
  },
  "analytics": {
    "total_problems_solved": 150,
    "easy_solved": 50,
    "medium_solved": 75,
    "hard_solved": 25,
    "current_streak": 7,
    "longest_streak": 30,
    "topic_distribution": {},
    "platform_distribution": {}
  },
  "platforms": [
    { "name": "leetcode", "username": "johndoe", "last_synced": "2024-03-07T10:30:00" }
  ]
}
```
Returns 404 if portfolio is not found or `is_public = false`.

### Generate / Refresh Portfolio
```http
POST /portfolio/generate
Authorization: Bearer {token}
```
Ensures the portfolio slug exists (auto-generates from username if missing).

Response: `{ "message": "Portfolio generated", "portfolio_url": "/portfolio/johndoe" }`

---

## 11. Mentoring

### Assign Mentor to Student
```http
POST /mentoring/assignments
Authorization: Bearer {token}
Content-Type: application/json
```
Roles: faculty, dept_admin, management.

Request body (`MentorAssignmentCreate`): `{ "mentor_id": 5, "student_id": 12 }`

One active mentor per student is enforced at the database level.

### Get My Students (mentor view)
```http
GET /mentoring/my-students
Authorization: Bearer {token}
```
Roles: faculty, dept_admin, management. Returns all students currently assigned to the caller.

### Get My Mentor (student view)
```http
GET /mentoring/my-mentor
Authorization: Bearer {token}
```
Returns the mentor assigned to the current student. 404 if none assigned.

### Write Feedback for Student
```http
POST /mentoring/feedback
Authorization: Bearer {token}
Content-Type: application/json
```
Roles: faculty, dept_admin, management.

Request body (`MentorFeedbackCreate`): `{ "student_id": 12, "content": "Great improvement this week.", "rating": 4 }`

### Get My Feedback (student view)
```http
GET /mentoring/feedback?unread_only=false
Authorization: Bearer {token}
```
`unread_only` defaults to `false`.

### Mark Feedback as Read
```http
PUT /mentoring/feedback/{feedback_id}/read
Authorization: Bearer {token}
```

### Create Coding Goal
```http
POST /mentoring/goals
Authorization: Bearer {token}
Content-Type: application/json
```
Roles: faculty, dept_admin, management.

Request body (`CodingGoalCreate`): `{ "student_id": 12, "title": "Solve 10 DP problems", "target_date": "2024-04-01" }`

### Get My Goals (student view)
```http
GET /mentoring/goals
Authorization: Bearer {token}
```

### Create Problem Note
```http
POST /mentoring/notes
Authorization: Bearer {token}
Content-Type: application/json
```
Any authenticated user can create notes for their own problems.

Request body (`ProblemNoteCreate`): `{ "problem_stat_id": 42, "note": "Remember to check edge cases." }`

### Get Problem Notes
```http
GET /mentoring/notes?problem_stat_id=42
Authorization: Bearer {token}
```
`problem_stat_id` is optional — omit to get all notes.

### Get Student Progress Summary
```http
GET /mentoring/students/{student_id}/progress
Authorization: Bearer {token}
```
Roles: faculty, dept_admin, management.

---

## 12. Faculty — Student Management

All endpoints require faculty, dept_admin, management, or super_admin role.  
`super_admin` must pass `?college_id=X` to target a specific college.

### List Students
```http
GET /faculty/students?college_id=1
Authorization: Bearer {token}
```

### Create Student
```http
POST /faculty/students
Authorization: Bearer {token}
Content-Type: application/json
```
Request body (`StudentCreate`): `username`, `email`, `full_name`, `department` (opt), `batch_year` (opt), `enrollment_number` (opt).  
Sends a welcome email if email service is configured.

### Get Student
```http
GET /faculty/students/{student_id}
Authorization: Bearer {token}
```

### Update Student
```http
PUT /faculty/students/{student_id}
Authorization: Bearer {token}
Content-Type: application/json
```
Request body (`StudentUpdate`): any subset of student fields.

### Delete Student
```http
DELETE /faculty/students/{student_id}
Authorization: Bearer {token}
```

### Reset Student Password
```http
POST /faculty/students/{student_id}/reset-password
Authorization: Bearer {token}
```
Generates and returns a temporary password. Sets `is_first_login = true`.

### Bulk Upload Students (Excel)
```http
POST /faculty/students/bulk-upload
Authorization: Bearer {token}
Content-Type: multipart/form-data

file=<Excel file (.xlsx / .xls)>
send_emails=true
college_id=1  (super_admin only)
```
Required columns: `email`, `username`, `full_name`.  
Optional columns: `department`, `batch_year`, `enrollment_number`, `faculty_username`.

If `faculty_username` is provided, the student is auto-assigned to that mentor.

### Bulk Upload Template
```http
GET /faculty/students/bulk-upload/template
Authorization: Bearer {token}
```
Returns expected column definitions so the frontend can build a download template.

### List College Faculty
```http
GET /faculty/college-faculty
Authorization: Bearer {token}
```

### Assign Student to Faculty
```http
POST /faculty/students/{student_id}/assign
Authorization: Bearer {token}
Content-Type: application/json

{ "faculty_id": 5 }
```

### Unassign Student from Faculty
```http
DELETE /faculty/students/{student_id}/assign
Authorization: Bearer {token}
```

### Get Student's Assigned Faculty
```http
GET /faculty/students/{student_id}/faculty
Authorization: Bearer {token}
```

### Bulk Assign Faculty
```http
POST /faculty/bulk-assign
Authorization: Bearer {token}
Content-Type: application/json
```

---

## 13. College

Available to roles: faculty, dept_admin, management, super_admin.  
`super_admin` can pass `?college_id=X` to view any college; others see their own.

### College Overview
```http
GET /college/overview?college_id=1
Authorization: Bearer {token}
```
Returns a comprehensive object:
```json
{
  "college": { "id": 1, "name": "...", "code": "ABC", "location": "...", "subscription_tier": "pro", "max_students": 1000, "is_active": true, "created_at": "..." },
  "stats": {
    "total_students": 500,
    "total_faculty": 30,
    "unassigned_students": 12,
    "total_problems_solved": 8450,
    "avg_problems_per_student": 16.9,
    "avg_streak": 3.2
  },
  "departments": [{ "name": "Computer Science", "student_count": 300 }],
  "batches": [{ "year": 2025, "student_count": 120 }],
  "faculty": [{ "id": 5, "full_name": "Prof. Sharma", "role": "faculty", "assigned_students": 18 }]
}
```

### Assignment Summary
```http
GET /college/assignments-summary?college_id=1
Authorization: Bearer {token}
```
Per-faculty breakdown of how many students each faculty member has assigned.

---

## 14. Management Analytics

Roles: dept_admin, management. (super_admin is excluded from `require_management_role` — use Dashboard or Admin endpoints instead.)

### College Overview
```http
GET /management/overview
Authorization: Bearer {token}
```

### Batch Analytics
```http
GET /management/batch/{batch_year}
Authorization: Bearer {token}
```

### Department Analytics
```http
GET /management/department/{department}
Authorization: Bearer {token}
```
`department` is URL-encoded, e.g. `Computer%20Science`.

### Inactive Students
```http
GET /management/inactive-students?days=7
Authorization: Bearer {token}
```
`days` defaults to 7. Returns students with no activity in the last `days` days.

### Placement Readiness
```http
GET /management/placement-readiness/{batch_year}
Authorization: Bearer {token}
```

### Assign Batch Mentor
```http
POST /management/assign-batch-mentor?mentor_id=5&batch_year=2025
Authorization: Bearer {token}
```
Assigns a single mentor to all students in a batch (within the caller's college).

Response: `{ "message": "Assigned mentor to 120 students", "count": 120 }`

---

## 15. Intelligence

The Intelligence layer provides AI-powered profile analysis, GitHub intelligence, placement matching, gap analysis, and a RAG chatbot.

### Student Intelligence Profile

#### My Profile
```http
GET /intelligence/student/me/profile
Authorization: Bearer {token}
```
Returns unified employability score, coding profile, GitHub summary, and skill breakdown for the current user.

#### My GitHub Analysis
```http
GET /intelligence/student/me/github
Authorization: Bearer {token}
```
Resolves the user's GitHub username from their connected `github` platform account (falls back to `Profile.github_username`). Returns repository stats, language breakdown, contribution patterns, and activity score.

#### Student Profile (staff view)
```http
GET /intelligence/student/{user_id}/profile
Authorization: Bearer {token}
```
Students can only view their own. Faculty can view students in their college.

#### Student GitHub Analysis (staff view)
```http
GET /intelligence/student/{user_id}/github
Authorization: Bearer {token}
```

#### Batch Intelligence
```http
GET /intelligence/batch/{batch_year}/intelligence
Authorization: Bearer {token}
```
Roles: dept_admin, management, super_admin. Returns aggregated scores for all students in the batch.

### GitHub Intelligence

#### Analyze Any GitHub Username
```http
GET /intelligence/github/{username}/analyze
Authorization: Bearer {token}
```
Returns full developer intelligence for any public GitHub username.

### Placement Matching

#### Match Myself to a Job
```http
POST /intelligence/placement/match/me
Authorization: Bearer {token}
Content-Type: application/json

{
  "job_description": "We are looking for a backend engineer...",
  "required_skills": ["Python", "FastAPI", "PostgreSQL"],
  "experience_level": "junior"
}
```

#### Match a Student to a Job (staff)
```http
POST /intelligence/placement/match/{user_id}
Authorization: Bearer {token}
Content-Type: application/json

{
  "job_description": "...",
  "required_skills": ["Java", "Spring"],
  "experience_level": "mid"
}
```

#### Rank All Candidates for a JD
```http
POST /intelligence/placement/rank-candidates
Authorization: Bearer {token}
Content-Type: application/json

{
  "job_description": "...",
  "required_skills": ["Python", "ML"],
  "batch_year": 2025,
  "department": "Computer Science",
  "top_n": 20
}
```
Roles: faculty, dept_admin, management, super_admin. `batch_year`, `department`, and `top_n` are optional filters.

### Gap Analysis

All gap analysis endpoints require roles: faculty, dept_admin, management, super_admin (skill-heatmap); or dept_admin, management, super_admin (all others).

#### Skill Coverage Heatmap
```http
GET /intelligence/gaps/skill-heatmap?department=Computer+Science
Authorization: Bearer {token}
```
`department` is optional — omit for college-wide heatmap.

#### Curriculum vs. Industry Gap
```http
GET /intelligence/gaps/curriculum?target_industry=product_companies
Authorization: Bearer {token}
```
`target_industry` options: `product_companies` (default), `service_companies`, `startups`, `research`.

#### Department Comparison
```http
GET /intelligence/gaps/department-comparison
Authorization: Bearer {token}
```

#### Employability Trends
```http
GET /intelligence/gaps/employability-trends?months=6
Authorization: Bearer {token}
```
`months` range: 1–24. Default: 6.

#### Training Recommendations
```http
GET /intelligence/gaps/training-recommendations
Authorization: Bearer {token}
```
Returns AI-generated training program recommendations based on detected skill gaps.

### RAG Chatbot

#### Query the Chatbot
```http
POST /intelligence/chatbot/query
Authorization: Bearer {token}
Content-Type: application/json

{
  "query": "Show top 10 placement-ready students",
  "context": {}
}
```
Accepts natural language queries about students, departments, and placement data. Responses are role-scoped — management users see college-wide data, students see only their own.

#### Suggested Queries
```http
GET /intelligence/chatbot/suggestions
Authorization: Bearer {token}
```
Returns role-appropriate suggested query strings for the chatbot UI.

### AI Profile Analysis (LLM)

#### Analyze My Profile with LLM
```http
POST /intelligence/profile/analyze/me
Authorization: Bearer {token}
```

#### Analyze a Student's Profile (staff)
```http
POST /intelligence/profile/analyze/{user_id}
Authorization: Bearer {token}
```

#### Get My AI Profile
```http
GET /intelligence/profile/me
Authorization: Bearer {token}
```

---

## 16. Chat

### List Conversations
```http
GET /chat/conversations
Authorization: Bearer {token}
```

### Get Conversation with a User
```http
GET /chat/conversations/{user_id}
Authorization: Bearer {token}
```
Returns message history with the specified user.

### Send Message (REST)
```http
POST /chat/messages
Authorization: Bearer {token}
Content-Type: application/json

{
  "recipient_id": 12,
  "content": "Hey, great solution!"
}
```

### Mark Conversation as Read
```http
PUT /chat/conversations/{user_id}/read
Authorization: Bearer {token}
```

### Get Unread Count
```http
GET /chat/unread-count
Authorization: Bearer {token}
```
Response: `{ "unread_count": 3 }`

### Get Chat Partners
```http
GET /chat/partners
Authorization: Bearer {token}
```
Returns users the current user has exchanged messages with.

### Delete Message
```http
DELETE /chat/messages/{message_id}
Authorization: Bearer {token}
```

### WebSocket Connection
```
WS /chat/ws/{user_id}?token={access_token}
```
Establishes a real-time WebSocket chat connection. Send and receive messages as JSON:
```json
{ "recipient_id": 12, "content": "Hello!" }
```

---

## 17. Admin (Super Admin)

All endpoints require `role = "super_admin"`.

### System Stats
```http
GET /admin/stats
Authorization: Bearer {token}
```

### Admin Dashboard
```http
GET /admin/dashboard
Authorization: Bearer {token}
```
Returns merged object: system stats + `total_students`, `total_faculty`, `colleges_list`, `recent_users`.

### College Management

#### List All Colleges
```http
GET /admin/colleges?include_stats=true
Authorization: Bearer {token}
```

#### Create College
```http
POST /admin/colleges
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "ABC Engineering College",
  "code": "ABCEC",
  "location": "Bengaluru",
  "max_students": 1000,
  "subscription_tier": "free"
}
```
`subscription_tier` options: `free`, `pro`, `enterprise`. `max_students` is optional.

#### Update College
```http
PUT /admin/colleges/{college_id}
Authorization: Bearer {token}
Content-Type: application/json

{ "name": "Updated Name", "is_active": true }
```

#### Delete College
```http
DELETE /admin/colleges/{college_id}
Authorization: Bearer {token}
```

### User Management

#### List All Users
```http
GET /admin/users
Authorization: Bearer {token}
```

#### Create User
```http
POST /admin/users
Authorization: Bearer {token}
Content-Type: application/json

{
  "username": "johndoe",
  "email": "johndoe@college.edu",
  "password": "temppass123",
  "full_name": "John Doe",
  "role": "student",
  "college_id": 1,
  "department": "Computer Science",
  "batch_year": 2025
}
```
`role` options: `student`, `faculty`, `dept_admin`, `management`, `super_admin`.  
`department` and `batch_year` are optional (recommended for students).

#### Update User
```http
PUT /admin/users/{user_id}
Authorization: Bearer {token}
Content-Type: application/json

{ "is_active": false, "role": "faculty" }
```

#### Delete User
```http
DELETE /admin/users/{user_id}
Authorization: Bearer {token}
```

#### Search Users
```http
GET /admin/users/search?q=john&role=student&college_id=1
Authorization: Bearer {token}
```

#### Get User
```http
GET /admin/users/{user_id}
Authorization: Bearer {token}
```

### Faculty Management

#### List All Faculty
```http
GET /admin/faculty
Authorization: Bearer {token}
```

#### Create Faculty
```http
POST /admin/faculty
Authorization: Bearer {token}
Content-Type: application/json

{
  "username": "prof_sharma",
  "email": "sharma@college.edu",
  "password": "temppass123",
  "full_name": "Dr. Sharma",
  "college_id": 1,
  "department": "Computer Science",
  "employee_id": "FAC001",
  "phone": "+91-9876543210",
  "specialization": "Algorithms"
}
```

#### Update Faculty
```http
PUT /admin/faculty/{faculty_id}
Authorization: Bearer {token}
Content-Type: application/json
```

#### Delete Faculty
```http
DELETE /admin/faculty/{faculty_id}
Authorization: Bearer {token}
```

#### Reset Faculty Password
```http
POST /admin/faculty/{faculty_id}/reset-password
Authorization: Bearer {token}
```
Returns a generated temporary password and sets `is_first_login = true`.

---

## 18. Error Responses

All error responses follow this format:
```json
{ "detail": "Human-readable error message" }
```

| Status Code | Meaning |
|---|---|
| `400 Bad Request` | Invalid input, duplicate resource, missing required field |
| `401 Unauthorized` | Missing, expired, or invalid JWT token |
| `403 Forbidden` | Authenticated but insufficient role/permissions |
| `404 Not Found` | Requested resource does not exist |
| `422 Unprocessable Entity` | Request body validation failed (Pydantic) |
| `500 Internal Server Error` | Unexpected server error |
| `502 Bad Gateway` | Upstream error (e.g. GitHub API unreachable) |

For `422` errors, the response includes a `detail` array with field-level validation messages.
