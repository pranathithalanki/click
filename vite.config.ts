import { defineConfig, loadEnv } from 'vite'
import tailwind from '@tailwindcss/vite'
import { studyApi } from './server/study'

export default defineConfig(({ mode }) => {
  const api = studyApi(loadEnv(mode, process.cwd(), 'GEMINI_'))
  return {
    plugins: [
      tailwind(),
      {
        name: 'click-local-study',
        configureServer(server) {
          server.middlewares.use(api)
        },
        configurePreviewServer(server) {
          server.middlewares.use(api)
        },
      },
    ],
  }
})
