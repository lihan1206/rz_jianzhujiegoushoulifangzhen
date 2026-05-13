import axios from 'axios'
import { message } from 'antd'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token')
  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')
    }
    const detail = error?.response?.data?.detail
    const text = typeof detail === 'string' && detail ? detail : error?.message || '请求失败，请稍后重试'
    message.error(text)
    return Promise.reject(error)
  }
)

export default http
