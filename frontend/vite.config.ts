import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  server: {
    // Mantém a porta configurada para o frontend
    strictPort: true,

    // Redirecionamento das requisições para a API
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${process.env.GV5_API_PORTA ?? '8000'}`,
        changeOrigin: true,
      },
    },
  },
})