import { createHash } from 'node:crypto'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { tokens } from './src/styles/tokens.ts'

const themeColors = (): Plugin => ({
  name: 'bills-theme-colors',
  transformIndexHtml: (html) =>
    html
      .replaceAll('__CANVAS_LIGHT__', tokens.light['bg-canvas'])
      .replaceAll('__CANVAS_DARK__', tokens.dark['bg-canvas']),
})

const siteUrl = (url: string): Plugin => ({
  name: 'bills-site-url',
  transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', url),
})

/**
 * CSP do build. Fica no HTML (e não no vercel.json) porque o hash do script
 * inline do tema muda quando as cores mudam: aqui ele é recalculado sozinho.
 * Só no build: o dev server do Vite usa scripts inline próprios.
 */
const contentSecurityPolicy = (apiUrl: string): Plugin => ({
  name: 'bills-csp',
  apply: 'build',
  enforce: 'post',
  transformIndexHtml: (html) => {
    // O navegador troca CRLF por LF antes de calcular o hash.
    const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
      ([, code]) =>
        `'sha256-${createHash('sha256').update(code.replace(/\r\n?/g, '\n')).digest('base64')}'`,
    )
    const csp = [
      "default-src 'self'",
      `script-src 'self' ${hashes.join(' ')}`,
      // styled-components e GSAP escrevem estilos em tempo de execução.
      "style-src 'self' 'unsafe-inline' https://api.fontshare.com",
      "font-src 'self' https://cdn.fontshare.com",
      "img-src 'self' data: blob:",
      `connect-src 'self' ${new URL(apiUrl).origin}`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')
    return html.replace(
      '<meta charset="UTF-8" />',
      `<meta charset="UTF-8" />\n  <meta http-equiv="Content-Security-Policy" content="${csp}" />`,
    )
  },
})

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  // Mesmo padrão de src/services/api.ts.
  const apiUrl = env.VITE_API_URL || 'https://bills-api-yokx.onrender.com/api'
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const site = env.VITE_SITE_URL || (host ? `https://${host}` : '')
  return {
    plugins: [react(), themeColors(), siteUrl(site.replace(/\/$/, '')), contentSecurityPolicy(apiUrl)],
  }
})
