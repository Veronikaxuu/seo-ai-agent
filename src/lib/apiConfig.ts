const API_BASE_URL =
  typeof import.meta.env.VITE_API_BASE_URL === 'string' && import.meta.env.VITE_API_BASE_URL.trim()
    ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, '')
    : 'http://localhost:8787'

export { API_BASE_URL }
