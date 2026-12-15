import { env } from '@/config'
import { useAuthStore } from '@/store'

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
type ErrorPayload = unknown

type QueryParams = Record<string, string | number | boolean | null | undefined>

interface ApiRequestOptions {
  method?: RequestMethod
  body?: unknown
  headers?: HeadersInit
  auth?: boolean
  retry?: boolean
  timeoutMs?: number
  params?: QueryParams
}

// Response envelope returned by every call: the decoded JSON payload.
interface ApiResponse<T> {
  data: T
}

type RefreshResponse = {
  access: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isHtmlDocument(value: string): boolean {
  return /(?:<!doctype\s+html|<(?:html|head|body)\b|&lt;(?:!doctype\s+html|html|head|body)\b)/i.test(
    value,
  )
}

function getPayloadMessage(payload: ErrorPayload): string | null {
  if (typeof payload === 'string') {
    const message = payload.trim()
    return message && !isHtmlDocument(message) ? message : null
  }
  if (Array.isArray(payload)) {
    const messages = payload.map((value) => getPayloadMessage(value)).filter(Boolean)
    return messages.length > 0 ? messages.join(' ') : null
  }
  if (!isRecord(payload)) return null

  for (const key of ['detail', 'message', 'error', 'non_field_errors']) {
    const message = getPayloadMessage(payload[key])
    if (message) return message
  }

  for (const value of Object.values(payload)) {
    const message = getPayloadMessage(value)
    if (message) return message
  }

  return null
}

export class ApiError extends Error {
  readonly status: number
  readonly payload: ErrorPayload

  constructor(status: number, payload: ErrorPayload) {
    super(
      getPayloadMessage(payload) ??
        (status >= 500
          ? `Le serveur API a rencontré une erreur interne (HTTP ${status}).`
          : `Erreur ${status}.`),
    )
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

// Raised when the request never produced an HTTP response: client-side timeout,
// aborted request or unreachable host. Without this wrapper the raw fetch
// rejection ("signal is aborted without reason") leaks into the UI.
export type ApiNetworkFailure = 'timeout' | 'aborted' | 'offline'

export class ApiNetworkError extends Error {
  readonly status = 0
  readonly failure: ApiNetworkFailure

  constructor(failure: ApiNetworkFailure) {
    super(`Requête API interrompue (${failure}).`)
    this.name = 'ApiNetworkError'
    this.failure = failure
  }
}

function isNativeBody(body: unknown): body is BodyInit {
  return (
    typeof body === 'string' ||
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof URLSearchParams ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body)
  )
}

function serializeBody(body: unknown): BodyInit | undefined {
  if (body === undefined) return undefined
  return isNativeBody(body) ? body : JSON.stringify(body)
}

function buildQueryString(params?: QueryParams) {
  if (!params) return ''
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.append(key, String(value))
  }

  const query = search.toString()
  return query ? `?${query}` : ''
}

function buildUrl(path: string, params?: QueryParams) {
  const base = `${env.apiBaseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
  return `${base}${buildQueryString(params)}`
}

async function parseResponse(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null

  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = env.apiTimeout,
  readBody = false,
): Promise<{ response: Response; payload: unknown }> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      ...init,
      credentials: 'include',
      signal: controller.signal,
    })
    // Le timeout couvre aussi la lecture du corps : un serveur qui envoie les
    // en-têtes puis bloque ne doit pas laisser la requête pendre indéfiniment.
    const payload = readBody ? await parseResponse(response) : null
    return { response, payload }
  } catch (error) {
    if (controller.signal.aborted) throw new ApiNetworkError('timeout')
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiNetworkError('aborted')
    }
    throw new ApiNetworkError('offline')
  } finally {
    window.clearTimeout(timeout)
  }
}

let refreshRequest: Promise<string | null> | null = null

async function refreshAccessToken() {
  if (refreshRequest) return refreshRequest

  const { refreshToken, setTokens, logout } = useAuthStore.getState()
  if (!refreshToken) return null

  refreshRequest = (async () => {
    try {
      const { response, payload } = await fetchWithTimeout(
        buildUrl('/authentication/token/refresh/'),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh: refreshToken }),
        },
        env.apiTimeout,
        true,
      )

      if (!response.ok || !isRecord(payload) || typeof payload.access !== 'string') {
        logout()
        return null
      }

      const data = payload as RefreshResponse
      setTokens({ accessToken: data.access })
      return data.access
    } catch {
      logout()
      return null
    } finally {
      refreshRequest = null
    }
  })()

  return refreshRequest
}

async function request<T>(path: string, options: ApiRequestOptions = {}): Promise<ApiResponse<T>> {
  const {
    method = 'GET',
    body,
    headers: initialHeaders,
    auth = true,
    retry = true,
    timeoutMs,
    params,
  } = options
  const headers = new Headers(initialHeaders)
  const requestBody = serializeBody(body)

  if (body !== undefined && !isNativeBody(body) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (auth && !headers.has('Authorization')) {
    const accessToken = useAuthStore.getState().accessToken
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  }

  const { response, payload } = await fetchWithTimeout(
    buildUrl(path, params),
    {
      method,
      headers,
      body: requestBody,
    },
    timeoutMs,
    true,
  )

  if (response.status === 401 && auth) {
    if (retry && useAuthStore.getState().refreshToken) {
      const refreshedToken = await refreshAccessToken()
      if (refreshedToken) {
        return request<T>(path, { ...options, retry: false })
      }
    }

    useAuthStore.getState().logout()
  }

  if (!response.ok) throw new ApiError(response.status, payload)
  return { data: payload as T }
}

export const apiClient = {
  get<T>(path: string, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}) {
    return request<T>(path, { ...options, method: 'GET' })
  },
  post<T>(path: string, body?: unknown, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}) {
    return request<T>(path, { ...options, method: 'POST', body })
  },
  put<T>(path: string, body?: unknown, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}) {
    return request<T>(path, { ...options, method: 'PUT', body })
  },
  patch<T>(path: string, body?: unknown, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}) {
    return request<T>(path, { ...options, method: 'PATCH', body })
  },
  delete<T>(path: string, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}) {
    return request<T>(path, { ...options, method: 'DELETE' })
  },
}

export type { ApiResponse }
