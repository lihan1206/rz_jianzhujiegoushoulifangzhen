import http from './http'

export interface Load {
  type: 'concentrated' | 'distributed'
  position?: number
  magnitude?: number
  start?: number
  end?: number
  intensity?: number
  label?: string
}

export interface StructureData {
  length: number
  elasticity_modulus: number
  moment_of_inertia: number
  support_type: 'simply_supported' | 'cantilever'
}

export interface DiagramPoint {
  x: number
  shear: number
  moment: number
  deflection: number
}

export interface AnalysisResult {
  support_reactions: { name: string; value: number; unit: string }[]
  max_moment: number
  max_shear: number
  max_deflection: number
  diagram_points: DiagramPoint[]
  warnings: string[]
}

export interface Project {
  id: number
  name: string
  description: string
  structure_type: string
  structure_data: StructureData
  loads: Load[]
  results: AnalysisResult | null
  created_at: string
  updated_at: string
}

export interface ProjectPayload {
  name: string
  description: string
  structure_type: 'simply_supported' | 'cantilever'
  structure_data: StructureData
  loads: Load[]
}

export interface ProjectUpdatePayload {
  name?: string
  description?: string
  structure_type?: 'simply_supported' | 'cantilever'
  structure_data?: StructureData
  loads?: Load[]
  results?: AnalysisResult | null
}

export interface AuthUser {
  id: number
  username: string
  display_name: string
}

export interface AuthLoginResponse {
  token: string
  expires_at: string
  user: AuthUser
}

export const projectsApi = {
  list: () => http.get<Project[]>('/projects').then((response) => response.data),
  get: (id: number) => http.get<Project>(`/projects/${id}`).then((response) => response.data),
  create: (data: ProjectPayload) => http.post<Project>('/projects', data).then((response) => response.data),
  update: (id: number, data: ProjectUpdatePayload) =>
    http.put<Project>(`/projects/${id}`, data).then((response) => response.data),
  delete: (id: number) => http.delete(`/projects/${id}`),
}

export const analysisApi = {
  analyzeBeam: (structure_data: StructureData, loads: Load[]) =>
    http.post<AnalysisResult>('/analysis/beam', { structure_data, loads }).then((response) => response.data),
}

export const authApi = {
  login: (username: string, password: string) =>
    http.post<AuthLoginResponse>('/auth/login', { username, password }).then((response) => response.data),
  me: () => http.get<AuthUser>('/auth/me').then((response) => response.data),
  logout: () => http.post('/auth/logout').then((response) => response.data),
}
