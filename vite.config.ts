// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig(() => {
  // Load .env files for this mode (e.g. .env.development)
  const target =  'http://localhost:5000'//  TODO ADD ENV currently loadEnv doesn't work in docker context

  return {
    plugins: [react(), tsconfigPaths()],
    server: {
      port: 5100,
      proxy: {
        '/api': {
          target,

          changeOrigin: true,
          secure: false, // if you use self-signed certificates in dev
        },
      },
    },
  }
})