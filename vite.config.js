import path from 'path'
import { fileURLToPath } from 'url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync } from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/* Vercel serves dist/404.html, with a real 404 status, for any address that is
   not a file or one of the routes in vercel.json. It is a copy of index.html,
   so the React app still boots there and shows NotFoundPage. */
const spa404 = {
  name: 'spa-404',
  apply: 'build',
  closeBundle() {
    copyFileSync(path.resolve(__dirname, 'dist/index.html'), path.resolve(__dirname, 'dist/404.html'))
  },
}

export default defineConfig({
  plugins: [react(), spa404],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
