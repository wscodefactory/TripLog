import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'triplog-release',
    transformIndexHtml(html) {
      const sha = process.env.VERCEL_GIT_COMMIT_SHA
      return sha && /^[a-f0-9]{40}$/.test(sha)
        ? html.replace('</head>', `<meta name="triplog-release" content="${sha}"></head>`)
        : html
    },
  }],
})
