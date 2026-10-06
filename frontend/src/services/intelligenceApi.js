import apiClient from './apiClient'

export const intelligenceApi = {
  // ── Student Intelligence ─────────────────────────────────────────────────

  getMyProfile: async () => {
    const res = await apiClient.get('/intelligence/student/me/profile')
    return res.data
  },

  getStudentProfile: async (userId) => {
    const res = await apiClient.get(`/intelligence/student/${userId}/profile`)
    return res.data
  },

  getBatchIntelligence: async (batchYear) => {
    const res = await apiClient.get(`/intelligence/batch/${batchYear}/intelligence`)
    return res.data
  },

  // ── GitHub Intelligence ──────────────────────────────────────────────────

  analyzeGitHub: async (username) => {
    const res = await apiClient.get(`/intelligence/github/${username}/analyze`)
    return res.data
  },

  getStudentGitHub: async (userId) => {
    const res = await apiClient.get(`/intelligence/student/${userId}/github`)
    return res.data
  },

  // Auto-resolve from connected PlatformAccount
  getMyGitHub: async () => {
    const res = await apiClient.get('/intelligence/student/me/github')
    return res.data
  },

  // ── Placement Matching ───────────────────────────────────────────────────

  matchMeToJob: async ({ jobDescription, requiredSkills, experienceLevel }) => {
    const res = await apiClient.post('/intelligence/placement/match/me', {
      job_description: jobDescription,
      required_skills: requiredSkills || [],
      experience_level: experienceLevel || 'fresher',
    })
    return res.data
  },

  matchStudentToJob: async (userId, { jobDescription, requiredSkills, experienceLevel }) => {
    const res = await apiClient.post(`/intelligence/placement/match/${userId}`, {
      job_description: jobDescription,
      required_skills: requiredSkills || [],
      experience_level: experienceLevel || 'fresher',
    })
    return res.data
  },

  rankCandidates: async ({ jobDescription, requiredSkills, batchYear, department, topN }) => {
    const res = await apiClient.post('/intelligence/placement/rank-candidates', {
      job_description: jobDescription,
      required_skills: requiredSkills || [],
      batch_year: batchYear || null,
      department: department || null,
      top_n: topN || 20,
    })
    return res.data
  },

  // ── Gap Analysis ─────────────────────────────────────────────────────────

  getSkillHeatmap: async (department = null) => {
    const params = department ? { department } : {}
    const res = await apiClient.get('/intelligence/gaps/skill-heatmap', { params })
    return res.data
  },

  getCurriculumGaps: async (targetIndustry = 'product_companies') => {
    const res = await apiClient.get('/intelligence/gaps/curriculum', {
      params: { target_industry: targetIndustry },
    })
    return res.data
  },

  getDepartmentComparison: async () => {
    const res = await apiClient.get('/intelligence/gaps/department-comparison')
    return res.data
  },

  getEmployabilityTrends: async (months = 6) => {
    const res = await apiClient.get('/intelligence/gaps/employability-trends', {
      params: { months },
    })
    return res.data
  },

  getTrainingRecommendations: async () => {
    const res = await apiClient.get('/intelligence/gaps/training-recommendations')
    return res.data
  },

  // ── RAG Chatbot ──────────────────────────────────────────────────────────

  chatbotQuery: async (query, context = null) => {
    const res = await apiClient.post('/intelligence/chatbot/query', {
      query,
      context,
    })
    return res.data
  },

  getChatbotSuggestions: async () => {
    const res = await apiClient.get('/intelligence/chatbot/suggestions')
    return res.data
  },

  // ── LLM Profile Analysis ─────────────────────────────────────────────────
  analyzeMyProfileWithLLM: async () => {
    const res = await apiClient.post('/intelligence/student/me/analyze-with-llm')
    return res.data
  },

  analyzeStudentWithLLM: async (userId) => {
    const res = await apiClient.post(`/intelligence/student/${userId}/analyze-with-llm`)
    return res.data
  },

  getMyAIProfile: async () => {
    const res = await apiClient.get('/intelligence/student/me/ai-profile')
    return res.data
  },
}
