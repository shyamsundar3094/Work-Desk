import axios from 'axios'
import { useAuthStore } from '../context/authStore'

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor: attach access token
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor: auto-refresh on 401
let isRefreshing = false
let failedQueue: Array<{ resolve: (v: any) => void; reject: (e: any) => void }> = []

const processQueue = (error: any, token: string | null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token)
  })
  failedQueue = []
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config

    if (error.response?.status === 401 && error.response?.data?.code === 'TOKEN_EXPIRED' && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`
          return api(original)
        })
      }

      original._retry = true
      isRefreshing = true

      const { refreshToken, setTokens, logout } = useAuthStore.getState()

      try {
        const { data } = await axios.post('/api/auth/refresh', { refreshToken })
        setTokens(data.accessToken, data.refreshToken)
        processQueue(null, data.accessToken)
        original.headers.Authorization = `Bearer ${data.accessToken}`
        return api(original)
      } catch (err) {
        processQueue(err, null)
        logout()
        window.location.href = '/login'
        return Promise.reject(err)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

// API helpers
export const authAPI = {
  me: () => api.get('/auth/me'),
}

export const membersAPI = {
  list: (params?: any) => api.get('/members', { params }),
  get: (id: string) => api.get(`/members/${id}`),
  create: (data: FormData) => api.post('/members', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id: string, data: FormData) => api.put(`/members/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deactivate: (id: string) => api.delete(`/members/${id}`),
}

export const leadsAPI = {
  list: (params?: any) => api.get('/leads', { params }),
  get: (id: string) => api.get(`/leads/${id}`),
  create: (data: any) => api.post('/leads', data),
  update: (id: string, data: any) => api.put(`/leads/${id}`, data),
  delete: (id: string) => api.delete(`/leads/${id}`),
  addFollowup: (id: string, data: any) => api.post(`/leads/${id}/followup`, data),
}

export const demosAPI = {
  list: (params?: any) => api.get('/demos', { params }),
  create: (data: any) => api.post('/demos', data),
  update: (id: string, data: any) => api.put(`/demos/${id}`, data),
  delete: (id: string) => api.delete(`/demos/${id}`),
}

export const docsAPI = {
  list: (params?: any) => api.get('/docs', { params }),
  create: (data: any) => api.post('/docs', data),
  update: (id: string, data: any) => api.put(`/docs/${id}`, data),
  uploadFile: (id: string, formData: FormData) => api.post(`/docs/${id}/upload`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteFile: (id: string, fileId: string) => api.delete(`/docs/${id}/files/${fileId}`),
}

export const projectsAPI = {
  list: (params?: any) => api.get('/projects', { params }),
  get: (id: string) => api.get(`/projects/${id}`),
  create: (data: any) => api.post('/projects', data),
  update: (id: string, data: any) => api.put(`/projects/${id}`, data),
  addMember: (id: string, memberId: string) => api.post(`/projects/${id}/members`, { memberId }),
  removeMember: (id: string, memberId: string) => api.delete(`/projects/${id}/members/${memberId}`),
}

export const tasksAPI = {
  list: (projectId: string, params?: any) => api.get(`/projects/${projectId}/tasks`, { params }),
  create: (projectId: string, data: any) => api.post(`/projects/${projectId}/tasks`, data),
  update: (projectId: string, taskId: string, data: any) => api.put(`/projects/${projectId}/tasks/${taskId}`, data),
  delete: (projectId: string, taskId: string) => api.delete(`/projects/${projectId}/tasks/${taskId}`),
  comments: (projectId: string, taskId: string) => api.get(`/projects/${projectId}/tasks/${taskId}/comments`),
  addComment: (projectId: string, taskId: string, text: string) => api.post(`/projects/${projectId}/tasks/${taskId}/comments`, { text }),
}

export const chatAPI = {
  messages: (projectId: string, params?: any) => api.get(`/chat/${projectId}/messages`, { params }),
  send: (projectId: string, formData: FormData) => api.post(`/chat/${projectId}/messages`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  pin: (messageId: string) => api.post(`/chat/messages/${messageId}/pin`),
  pinned: (projectId: string) => api.get(`/chat/${projectId}/pinned`),
}

export const notificationsAPI = {
  list: () => api.get('/notifications'),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
}

export const reportsAPI = {
  get: () => api.get('/reports'),
}
