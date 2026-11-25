import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function locationCitiesApi() {
  return {
    name: 'location-cities-api',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const requestUrl = new URL(request.url || '/', 'http://localhost')
        if (requestUrl.pathname !== '/api/locations/cities') {
          next()
          return
        }
        if (request.method !== 'GET') {
          response.statusCode = 405
          response.setHeader('Allow', 'GET')
          response.end()
          return
        }

        const countryCode = requestUrl.searchParams.get('countryCode')
        const stateCode = requestUrl.searchParams.get('stateCode') || ''
        if (!countryCode) {
          response.statusCode = 400
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ message: 'Choose a valid country and state.' }))
          return
        }

        try {
          const { getCitiesForLocation } = await import('./server/locations.js')
          const cities = getCitiesForLocation(countryCode, stateCode)
          if (!cities) {
            response.statusCode = 400
            response.setHeader('Content-Type', 'application/json')
            response.end(JSON.stringify({ message: 'Choose a valid country and state.' }))
            return
          }
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ cities }))
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), locationCitiesApi()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
