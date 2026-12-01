import { apiFetch } from '../auth.api'

const configuredApiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
const API_URL = configuredApiUrl.replace(/\/$/, '').endsWith('/api')
  ? configuredApiUrl.replace(/\/$/, '')
  : `${configuredApiUrl.replace(/\/$/, '')}/api`

export class TrainerApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function request<T>(path: string, method = 'GET', input?: object): Promise<T> {
  const response = await apiFetch(`${API_URL}/trainer${path}`, {
    method,
    cache: 'no-store',
    ...(input ? { body: JSON.stringify(input) } : {}),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message
    throw new TrainerApiError(message ?? 'Request failed', response.status)
  }
  return body as T
}
