import { env } from '@/config'

export const API_BASE = env.apiBaseUrl.replace(/\/+$/, '')
export const RECLAMATIONS_URL = `${API_BASE}/clients/reclamations/`
export const RECLAMATIONS_PATH = RECLAMATIONS_URL.slice(API_BASE.length)
