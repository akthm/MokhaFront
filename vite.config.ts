/**
 * Vite Configuration
 * 
 * Development: Uses Vite dev server with proxy to backend/oauth2-proxy
 * Production: Static build served by nginx (no proxy needed)
 */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig(({ mode }) => {
  const isDev = mode === 'development'
  
  // Development proxy configuration
  // In production, nginx handles all routing
  const proxyConfig = isDev ? {
    '/api': {
      target: 'http://localhost:5000',
      changeOrigin: true,
    },
    '/auth': {
      target: 'http://localhost:4180',
      changeOrigin: true,
    },
    '/oauth2': {
      target: 'http://localhost:4180',
      changeOrigin: true,
    },
  } : undefined

  return {
    plugins: [react(), tsconfigPaths()],
    
    build: {
      // Optimize for production (use esbuild minifier - built into Vite)
      minify: 'esbuild',
      sourcemap: false,
      chunkSizeWarningLimit: 500,
    },
    
    server: {
      port: 5173,
      host: true,
      proxy: proxyConfig,
    },
    
    preview: {
      port: 4173,
      host: true,
    },
  }
})