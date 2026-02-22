/**
 * BFF (Backend for Frontend) Authentication Provider
 * 
 * This provider implements cookie-based session authentication where:
 * - Browser never sees OAuth tokens (no XSS risk)
 * - Sessions are managed by oauth2-proxy + Redis
 * - Authentication state is determined by calling /auth/userinfo
 * - Login/logout are simple redirects to BFF endpoints
 */
import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { getConfigSync } from '../lib/config'

// =============================================================================
// Types
// =============================================================================

export interface BFFUser {
  /** Keycloak subject (unique user ID, typically UUID) */
  sub: string
  /** User's email address */
  email?: string
  /** Preferred username from Keycloak */
  username?: string
  /** User's roles/groups from Keycloak */
  groups: string[]
  /** Primary role (first admin/doctor/nurse role found, or 'user') */
  role: string
}

export interface BFFAuthState {
  /** Current authenticated user, or null if not authenticated */
  user: BFFUser | null
  /** Whether authentication state is still being determined */
  loading: boolean
  /** Whether user is authenticated */
  authenticated: boolean
  /** Error message if authentication check failed */
  error: string | null
  /** Trigger login flow - redirects to Keycloak via BFF */
  login: (returnTo?: string) => void
  /** Trigger logout flow - clears session and optionally Keycloak session */
  logout: (global?: boolean) => void
  /** Force refresh of user info from server */
  refresh: () => Promise<void>
}

// =============================================================================
// Context
// =============================================================================

const BFFAuthContext = createContext<BFFAuthState | undefined>(undefined)

// =============================================================================
// Configuration (from runtime config)
// =============================================================================

function getAuthConfig() {
  const config = getConfigSync()
  return {
    userInfoUrl: config.userInfoUrl,
    loginUrl: config.loginUrl,
    logoutUrl: config.logoutUrl,
    refreshInterval: 5 * 60 * 1000, // 5 minutes
    fetchTimeout: 10000,
  }
}

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Parse the groups string from the userinfo response
 * Groups can be comma or space separated
 */
function parseGroups(groups: unknown): string[] {
  if (!groups) return []
  
  // oauth2-proxy may return groups as an array or a string
  if (Array.isArray(groups)) {
    return groups.map(g => String(g).trim()).filter(Boolean)
  }
  
  if (typeof groups === 'string') {
    return groups
      .replace(/,/g, ' ')
      .split(/\s+/)
      .map(g => g.trim())
      .filter(Boolean)
  }
  
  return []
}

/**
 * Determine primary role from groups
 */
function getPrimaryRole(groups: string[]): string {
  const roleHierarchy = ['admin', 'doctor', 'nurse', 'user']
  for (const role of roleHierarchy) {
    if (groups.some(g => g.toLowerCase().includes(role))) {
      return role
    }
  }
  return 'user'
}

/**
 * Fetch user info from BFF with timeout
 */
async function fetchUserInfo(): Promise<BFFUser | null> {
  const config = getAuthConfig()
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), config.fetchTimeout)
  
  try {
    const response = await fetch(config.userInfoUrl, {
      method: 'GET',
      credentials: 'include', // Include cookies!
      headers: {
        'Accept': 'application/json',
      },
      signal: controller.signal,
    })
    
    clearTimeout(timeoutId)
    
    if (response.status === 401 || response.status === 403) {
      // Not authenticated - return null (don't throw)
      console.log('[BFFAuth] Not authenticated (401/403)')
      return null
    }
    
    if (!response.ok) {
      // Server error - throw to be caught by refresh()
      const error = new Error(`Failed to fetch user info: ${response.status} ${response.statusText}`)
      ;(error as any).status = response.status
      throw error
    }
    
    const data = await response.json()
    console.log('[BFFAuth] User info received:', data)
    
    // oauth2-proxy returns fields with capital letters:
    // - user: <sub-claim> (Keycloak subject/UUID)
    // - email: <email>
    // - PreferredUsername: <username>
    // - groups: <groups-string> (optional)
    const sub = data.user || data.sub
    
    // Handle empty or invalid response
    if (!sub) {
      console.log('[BFFAuth] Invalid user info response (no user/sub field)')
      return null
    }
    
    const groups = parseGroups(data.groups)
    
    return {
      sub,
      email: data.email || undefined,
      username: data.preferredUsername || data.PreferredUsername || data.preferred_username || undefined,
      groups,
      role: getPrimaryRole(groups),
    }
  } catch (error) {
    clearTimeout(timeoutId)
    if ((error as Error).name === 'AbortError') {
      const timeoutError = new Error('User info request timed out')
      ;(timeoutError as any).isTimeout = true
      throw timeoutError
    }
    throw error
  }
}

// =============================================================================
// Provider Component
// =============================================================================

export interface BFFAuthProviderProps {
  children: React.ReactNode
  /** Called when user is authenticated */
  onAuthenticated?: (user: BFFUser) => void
  /** Called when user logs out or session expires */
  onUnauthenticated?: () => void
}

export const BFFAuthProvider: React.FC<BFFAuthProviderProps> = ({
  children,
  onAuthenticated,
  onUnauthenticated,
}) => {
  const [user, setUser] = useState<BFFUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const refreshTimerRef = useRef<number | null>(null)
  const previousAuthState = useRef<boolean | null>(null)

  // -------------------------------------------------------------------------
  // Refresh user info
  // -------------------------------------------------------------------------
  const refresh = useCallback(async () => {
    try {
      setError(null)
      const userInfo = await fetchUserInfo()
      
      // Update user state
      setUser(userInfo)
      
      // Trigger callbacks on auth state change
      const isAuthenticated = userInfo !== null
      if (previousAuthState.current !== null && previousAuthState.current !== isAuthenticated) {
        if (isAuthenticated && onAuthenticated) {
          onAuthenticated(userInfo!)
        } else if (!isAuthenticated && onUnauthenticated) {
          onUnauthenticated()
        }
      }
      previousAuthState.current = isAuthenticated
      
    } catch (err) {
      const error = err as any
      console.error('[BFFAuth] Failed to refresh user info:', err)
      
      // Differentiate error types:
      // 1. Auth errors (401/403) → user is not authenticated, clear state
      // 2. Timeout errors → keep current state, just log warning
      // 3. Server errors (5xx) → keep current state, just log warning
      // 4. Network errors → keep current state, just log warning
      
      if (error.status === 401 || error.status === 403) {
        // Confirmed auth failure from server
        console.warn('[BFFAuth] Auth error (401/403), clearing user state')
        setError('Authentication required')
        setUser(null)
        previousAuthState.current = false
        if (onUnauthenticated) {
          onUnauthenticated()
        }
      } else if (error.isTimeout) {
        // Timeout - don't clear user, they might still be authenticated
        console.warn('[BFFAuth] Timeout during refresh, keeping current user state')
        setError('Connection timeout - will retry')
      } else if (error.status >= 500) {
        // Server error - don't clear user
        console.warn('[BFFAuth] Server error during refresh, keeping current user state')
        setError('Server temporarily unavailable')
      } else {
        // Network or other error - don't clear user
        console.warn('[BFFAuth] Network error during refresh, keeping current user state')
        setError('Network error - will retry')
      }
    }
  }, [onAuthenticated, onUnauthenticated])

  // -------------------------------------------------------------------------
  // Initial load
  // -------------------------------------------------------------------------
  useEffect(() => {
    console.log('[BFFAuth] Initializing...')
    const config = getAuthConfig()
    
    const init = async () => {
      try {
        await refresh()
      } finally {
        setLoading(false)
      }
    }
    
    init()
    
    // Set up periodic refresh
    if (config.refreshInterval > 0) {
      refreshTimerRef.current = window.setInterval(() => {
        console.log('[BFFAuth] Periodic refresh')
        refresh()
      }, config.refreshInterval)
    }
    
    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current)
      }
    }
  }, [refresh])

  // -------------------------------------------------------------------------
  // Login
  // -------------------------------------------------------------------------
  const login = useCallback((returnTo?: string) => {
    const config = getAuthConfig()
    const currentPath = returnTo || window.location.pathname + window.location.search
    const loginUrl = `${config.loginUrl}?returnTo=${encodeURIComponent(currentPath)}`
    console.log('[BFFAuth] Redirecting to login:', loginUrl)
    window.location.href = loginUrl
  }, [])

  // -------------------------------------------------------------------------
  // Logout
  // -------------------------------------------------------------------------
  const logout = useCallback((global: boolean = false) => {
    const config = getAuthConfig()
    console.log('[BFFAuth] Logging out', { global })
    
    // Clear local state immediately
    setUser(null)
    previousAuthState.current = false
    
    // Redirect to logout endpoint
    const logoutUrl = global 
      ? `${config.logoutUrl}?global=true`
      : config.logoutUrl
    window.location.href = logoutUrl
  }, [])

  // -------------------------------------------------------------------------
  // Context value
  // -------------------------------------------------------------------------
  const value: BFFAuthState = {
    user,
    loading,
    authenticated: user !== null,
    error,
    login,
    logout,
    refresh,
  }

  return (
    <BFFAuthContext.Provider value={value}>
      {children}
    </BFFAuthContext.Provider>
  )
}

// =============================================================================
// Hook
// =============================================================================

export function useBFFAuth(): BFFAuthState {
  const context = useContext(BFFAuthContext)
  if (context === undefined) {
    throw new Error('useBFFAuth must be used within a BFFAuthProvider')
  }
  return context
}

// =============================================================================
// Compatibility Layer
// =============================================================================
// These exports maintain API compatibility with the old KeycloakProvider

/** @deprecated Use BFFUser instead */
export type User = BFFUser

/** @deprecated Use useBFFAuth instead */
export const useKeycloak = useBFFAuth

/** @deprecated Use BFFAuthProvider instead */
export const KeycloakProvider = BFFAuthProvider

export default BFFAuthProvider
