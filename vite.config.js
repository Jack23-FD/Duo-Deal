import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    strictPort: true
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router)/ },
            { name: 'vendor-antd', test: /node_modules[\\/](antd|@ant-design|rc-)/ },
            { name: 'vendor-motion', test: /node_modules[\\/](framer-motion|gsap)/ },
          ]
        }
      }
    }
  }
})
