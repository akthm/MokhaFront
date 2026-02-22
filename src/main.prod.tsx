/**
 * Application Entry Point
 * 
 * Production: BFF authentication (cookie-based, secure)
 * Development: Can use either BFF or Keycloak via VITE_AUTH_MODE
 */
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { getConfig } from './lib/config'
import { BFFAuthProvider } from './auth/BFFAuthProvider'

// =============================================================================
// Bootstrap Application
// =============================================================================

async function bootstrap() {
  console.log('[App] Starting application...')
  
  // Load runtime configuration first
  const config = await getConfig()
  console.log('[App] Configuration loaded:', { 
    environment: config.environment,
    authMode: config.authMode,
  })
  
  // Mount the application
  const root = ReactDOM.createRoot(document.getElementById('root')!)
  
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <BFFAuthProvider>
          <App />
        </BFFAuthProvider>
      </BrowserRouter>
    </React.StrictMode>
  )
}

// Start the application
bootstrap().catch((error) => {
  console.error('[App] Failed to start:', error)
  // Show error to user
  const root = document.getElementById('root')
  if (root) {
    root.innerHTML = `
      <div style="padding: 20px; text-align: center;">
        <h1>Application Error</h1>
        <p>Failed to load application. Please refresh the page.</p>
        <pre style="text-align: left; background: #f5f5f5; padding: 10px;">${error.message}</pre>
      </div>
    `
  }
})
