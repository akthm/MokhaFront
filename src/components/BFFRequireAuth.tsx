/**
 * BFF-aware authentication guard component.
 * 
 * Redirects unauthenticated users to /auth/login (oauth2-proxy).
 * No token handling - uses cookie-based sessions.
 */
import React, { useEffect } from 'react'
import { useBFFAuth } from '../auth/BFFAuthProvider'

interface BFFRequireAuthProps {
  children: React.ReactNode
  /**
   * Optional roles required to access the content.
   * User must have at least one of these roles.
   */
  roles?: string[]
  /**
   * Component to render while checking authentication
   */
  loadingComponent?: React.ReactNode
  /**
   * Component to render when user lacks required roles
   */
  forbiddenComponent?: React.ReactNode
}

const DefaultLoading: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white"></div>
      <p className="mt-2 text-gray-600 dark:text-gray-300">Loading...</p>
    </div>
  </div>
)

const DefaultForbidden: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-300">
        You don't have permission to access this page.
      </p>
    </div>
  </div>
)

export const BFFRequireAuth: React.FC<BFFRequireAuthProps> = ({
  children,
  roles,
  loadingComponent,
  forbiddenComponent,
}) => {
  const { authenticated, loading, user, login } = useBFFAuth()

  useEffect(() => {
    // If not loading and not authenticated, redirect to login
    if (!loading && !authenticated) {
      console.log('[BFFRequireAuth] Not authenticated, redirecting to login')
      login()
    }
  }, [loading, authenticated, login])

  // Still checking session
  if (loading) {
    return <>{loadingComponent || <DefaultLoading />}</>
  }

  // Not authenticated - will redirect
  if (!authenticated) {
    return null
  }

  // Check roles if specified
  if (roles && roles.length > 0 && user) {
    const hasRequiredRole = roles.some(role => 
      user.groups?.includes(role) || user.role === role
    )
    if (!hasRequiredRole) {
      console.log('[BFFRequireAuth] User lacks required roles:', roles)
      return <>{forbiddenComponent || <DefaultForbidden />}</>
    }
  }

  return <>{children}</>
}

export default BFFRequireAuth
