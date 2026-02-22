import React, { useEffect, useRef } from 'react'
import { useBFFAuth } from '../auth/BFFAuthProvider'

export const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authenticated, loading, login } = useBFFAuth()
  const loginAttempted = useRef(false)
  const hasBeenAuthenticated = useRef(false)
  const renderCount = useRef(0)
  renderCount.current++

  // Track if we've ever been authenticated in this session
  // This prevents redirect loops after successful OAuth callback
  if (authenticated) {
    hasBeenAuthenticated.current = true
  }

  // Check if we're coming back from an OAuth callback
  const isOAuthCallback = window.location.pathname.includes('/oauth2/callback') ||
                           window.location.search.includes('code=') ||
                           window.location.search.includes('state=')

  console.log('[RequireAuth] RENDER #' + renderCount.current, { 
    authenticated, 
    loading, 
    loginAttempted: loginAttempted.current,
    hasBeenAuthenticated: hasBeenAuthenticated.current,
    isOAuthCallback,
    currentURL: window.location.href
  })

  useEffect(() => {
    console.log('[RequireAuth] useEffect triggered', { 
      loading, 
      authenticated, 
      loginAttempted: loginAttempted.current,
      hasBeenAuthenticated: hasBeenAuthenticated.current,
      isOAuthCallback
    })
    
    // Don't redirect if:
    // 1. Still loading
    // 2. Already authenticated
    // 3. Login already attempted in this mount cycle
    // 4. We've been authenticated before (prevents redirect after successful login)
    // 5. We're in the middle of an OAuth callback flow
    if (!loading && !authenticated && !loginAttempted.current && !hasBeenAuthenticated.current && !isOAuthCallback) {
      console.log('[RequireAuth] ⚠️ TRIGGERING LOGIN REDIRECT ⚠️')
      loginAttempted.current = true
      login()
    } else {
      console.log('[RequireAuth] Skipping login:', { 
        reason: loading 
          ? 'still loading' 
          : authenticated 
          ? 'already authenticated' 
          : loginAttempted.current 
          ? 'login already attempted'
          : hasBeenAuthenticated.current
          ? 'was authenticated before (session active)'
          : isOAuthCallback
          ? 'OAuth callback in progress'
          : 'unknown'
      })
    }
    return () => {
      console.log('[RequireAuth] useEffect cleanup')
    }
  }, [loading, authenticated, login, isOAuthCallback])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white"></div>
          <p className="mt-2 text-gray-600 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    )
  }

  if (!authenticated) {
    return null // Will redirect to login
  }

  return <>{children}</>
}
