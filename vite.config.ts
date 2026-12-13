import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { tokens } from './src/styles/tokens.ts'

const themeColors = (): Plugin => ({
  name: 'bills-theme-colors',
  transformIndexHtml: (html) =>
    html
      .replaceAll('__CANVAS_LIGHT__', tokens.light['bg-canvas'])
      .replaceAll('__CANVAS_DARK__', tokens.dark['bg-canvas']),
})

export default defineConfig({
  plugins: [react(), themeColors()],
})
