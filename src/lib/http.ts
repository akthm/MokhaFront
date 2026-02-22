/**
 * Production HTTP Client
 * 
 * Simple, clean HTTP client for BFF architecture:
 * - All requests use same-origin (no CORS issues)
 * - Authentication via HttpOnly cookies (secure by default)
 * - CSRF protection for mutating requests
 * - Automatic redirect to login on 401
 */

import { getConfigSync } from './config'

// =============================================================================
// Types
// =============================================================================

export interface ApiError {
  status: number
  message: string
  body?: unknown
}

export interface RequestOptions extends Omit<RequestInit, 'credentials'> {
  /** Skip automatic redirect to login on 401 */
  noRedirectOn401?: boolean
}

// =============================================================================
// CSRF Token Management
// =============================================================================

let csrfToken: string | null = null

function getCsrfFromCookie(): string | null {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : null
}

async function ensureCsrfToken(): Promise<string | null> {
  if (csrfToken) return csrfToken
  
  // Try cookie first
  csrfToken = getCsrfFromCookie()
  if (csrfToken) return csrfToken
  
  // Fetch from server
  try {
    const config = getConfigSync()
    const res = await fetch(config.csrfEndpoint, { credentials: 'include' })
    if (res.ok) {
      const data = await res.json()
      csrfToken = data.csrfToken
    }
  } catch {
    // Ignore - CSRF might not be required
  }
  
  return csrfToken
}

export function clearCsrfToken(): void {
  csrfToken = null
}

// =============================================================================
// API Client
// =============================================================================

/**
 * Make an API request
 * 
 * @example
 * // GET request
 * const users = await api('/api/users')
 * 
 * // POST request
 * const user = await api('/api/users', {
 *   method: 'POST',
 *   body: JSON.stringify({ name: 'John' })
 * })
 */
export async function api<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const config = getConfigSync()
  const url = config.apiBaseUrl + path
  
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  
  // Set Content-Type for requests with body
  if (options.body && !(options.body instanceof FormData)) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
  }
  
  // Add CSRF token for mutating requests
  const method = options.method?.toUpperCase() ?? 'GET'
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const token = await ensureCsrfToken()
    if (token) {
      headers.set('X-CSRF-Token', token)
    }
  }
  
  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include', // Always include cookies
  })
  
  // Handle 401 - redirect to login
  if (response.status === 401 && !options.noRedirectOn401) {
    const returnTo = encodeURIComponent(window.location.pathname + window.location.search)
    window.location.href = `${config.loginUrl}?returnTo=${returnTo}`
    throw { status: 401, message: 'Unauthorized' } as ApiError
  }
  
  // Parse response
  const text = await response.text()
  let body: unknown = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }
  
  if (!response.ok) {
    const bodyRecord = body as Record<string, unknown> | null
    throw {
      status: response.status,
      message: (bodyRecord?.error as string) ?? (bodyRecord?.message as string) ?? response.statusText,
      body,
    } as ApiError
  }
  
  return body as T
}

// =============================================================================
// Convenience Methods
// =============================================================================

export const http = {
  get: <T = unknown>(path: string, options?: RequestOptions) => 
    api<T>(path, { ...options, method: 'GET' }),
    
  post: <T = unknown>(path: string, data?: unknown, options?: RequestOptions) =>
    api<T>(path, { 
      ...options, 
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),
    
  put: <T = unknown>(path: string, data?: unknown, options?: RequestOptions) =>
    api<T>(path, { 
      ...options, 
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    }),
    
  patch: <T = unknown>(path: string, data?: unknown, options?: RequestOptions) =>
    api<T>(path, { 
      ...options, 
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    }),
    
  delete: <T = unknown>(path: string, options?: RequestOptions) =>
    api<T>(path, { ...options, method: 'DELETE' }),
}
