export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'
).replace(/\/+$/, '')

export const CONTACT_EMAIL =
  import.meta.env.VITE_CONTACT_EMAIL || 'support@example.com'
