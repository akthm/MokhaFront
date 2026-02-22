/**
 * Runtime Configuration
 * 
 * This module provides runtime configuration that can be injected at deploy time
 * without rebuilding the application. In production, nginx serves /config.json
 * which can be mounted as a ConfigMap in Kubernetes.
 * 
 * Configuration hierarchy (higher overrides lower):
 * 1. /config.json (runtime - production)
 * 2. window.__APP_CONFIG__ (injected by server)
 * 3. Defaults (fallback)
 */

// =============================================================================
// Types
// =============================================================================

export interface AppConfig {
  /** API base URL - empty string means same origin (recommended for BFF) */
  apiBaseUrl: string
  /** Authentication mode: 'bff' (recommended) or 'keycloak' */
  authMode: 'bff' | 'keycloak'
  /** Login endpoint */
  loginUrl: string
  /** Logout endpoint */
  logoutUrl: string
  /** User info endpoint */
  userInfoUrl: string
  /** CSRF endpoint */
  csrfEndpoint: string
  /** Application environment */
  environment: 'development' | 'staging' | 'production'
}

// =============================================================================
// Defaults
// =============================================================================

const DEFAULT_CONFIG: AppConfig = {
  apiBaseUrl: '', // Same origin - let nginx handle routing
  authMode: 'bff',
  loginUrl: '/auth/login',
  logoutUrl: '/auth/logout',
  userInfoUrl: '/auth/userinfo',
  csrfEndpoint: '/auth/csrf',
  environment: 'production',
}

// =============================================================================
// Runtime Config Loader
// =============================================================================

let configPromise: Promise<AppConfig> | null = null
let cachedConfig: AppConfig | null = null

/**
 * Check if running in development mode
 */
function isDevelopment(): boolean {
  return import.meta.env?.DEV === true
}

/**
 * Load configuration from /config.json (production)
 */
async function loadRuntimeConfig(): Promise<Partial<AppConfig>> {
  // In development, skip runtime config fetch
  if (isDevelopment()) {
    console.log('[Config] Development mode - using defaults')
    return {}
  }

  try {
    const response = await fetch('/config.json', {
      cache: 'no-store', // Always get fresh config
    })
    
    if (!response.ok) {
      console.warn('[Config] No runtime config found, using defaults')
      return {}
    }
    
    const config = await response.json()
    console.log('[Config] Loaded runtime config:', config)
    return config
  } catch (error) {
    console.warn('[Config] Failed to load runtime config:', error)
    return {}
  }
}

/**
 * Get application configuration
 * Merges runtime config with defaults
 */
export async function getConfig(): Promise<AppConfig> {
  if (cachedConfig) {
    return cachedConfig
  }

  if (!configPromise) {
    configPromise = (async () => {
      // Check for injected config first
      const injectedConfig = (window as unknown as Record<string, unknown>).__APP_CONFIG__ as Partial<AppConfig> | undefined
      
      // Load runtime config
      const runtimeConfig = await loadRuntimeConfig()
      
      // Merge configs: defaults < runtime < injected
      cachedConfig = {
        ...DEFAULT_CONFIG,
        ...runtimeConfig,
        ...injectedConfig,
      }
      
      console.log('[Config] Final config:', cachedConfig)
      return cachedConfig
    })()
  }

  return configPromise
}

/**
 * Get configuration synchronously (only works after getConfig() has been called)
 * Returns defaults if config hasn't been loaded yet
 */
export function getConfigSync(): AppConfig {
  return cachedConfig ?? DEFAULT_CONFIG
}

/**
 * Check if config has been loaded
 */
export function isConfigLoaded(): boolean {
  return cachedConfig !== null
}
