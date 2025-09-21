export type HttpError = { status: number; message?: string; body?: unknown }

let accessToken: string | null = null

export function setAccessToken(tok: string | null) { accessToken = tok }
export function getAccessToken(): string | null { return accessToken }
export function clearAccessToken() { accessToken = null }

const CSRF_COOKIE =
  (import.meta as any).env?.VITE_CSRF_COOKIE_NAME || 'csrf_refresh_root'; // <- match backend

function getCsrfFromCookie(): string {
  const m = document.cookie.match(
    new RegExp('(?:^|; )' + CSRF_COOKIE.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)')
  );
  return m ? decodeURIComponent(m[1]) : '';
}

let refreshPromise: Promise<void> | null = null

async function refreshAccessToken(): Promise<void> {
  if (refreshPromise) return refreshPromise
  const csrf = getCsrfFromCookie(); 
  refreshPromise = fetch('/api/auth/refresh', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Accept': 'application/json', 'X-CSRF-Token': csrf }
  })
  .then(async (res) => {
    const text = await res.text()
    let body: any = null
    try { body = text ? JSON.parse(text) : null } catch { body = text }
    if (!res.ok || !body?.access_token) {
      throw { status: res.status, message: (body && body.error) || 'refresh failed', body } as HttpError
    }
    setAccessToken(body.access_token)
  })
  .finally(() => { refreshPromise = null })
  return refreshPromise
}

async function parseJSON(res: Response) {
  const text = await res.text()
  try { return text ? JSON.parse(text) : null } catch { return text }
}

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const doFetch = async (): Promise<Response> => {
    const headers = new Headers(init.headers || {})
    headers.set('Accept', 'application/json')
    const hasBody = init.body && !(init.body instanceof FormData)
    if (hasBody && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
    const res = await fetch(path, { credentials: 'include', ...init, headers })
    return res
  }

  let res = await doFetch()
  if (res.status === 401) {
    try { await refreshAccessToken(); res = await doFetch() }
    catch (e) { throw (e as HttpError) }
  }

  const body = await parseJSON(res)
  if (!res.ok) throw { status: res.status, message: (body as any)?.error ?? res.statusText, body } as HttpError
  return body as T
}

export async function tryBootstrapFromRefresh(): Promise<boolean> {
  const csrf = getCsrfFromCookie();
  if (!csrf) return false
  try { await refreshAccessToken(); return true }
  catch { clearAccessToken(); return false }
}

export function decodeJwt<T = any>(token: string): T | null {
  try {
    const [, payload] = token.split('.')
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(decodeURIComponent(escape(json)))
  } catch { return null }
}
