import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ plugins: [react()], base: './', build: { cssTarget: ['chrome111', 'safari16.2', 'firefox113'] } })
