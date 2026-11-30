import { apiFetch } from '../auth.api'
import type {
  Attempt,
  CompetencyCategory,
  GradeBatch,
  GradeMatrix,
  ProgramImpact,
  ProgramStructure,
  ResultInput,
  SetupHistory,
  SetupProgram,
} from '../../types/grades.type'

const configuredApiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
const API_URL = configuredApiUrl.replace(/\/$/, '').endsWith('/api')
  ? configuredApiUrl.replace(/\/$/, '')
  : `${configuredApiUrl.replace(/\/$/, '')}/api`

export class GradesApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, method = 'GET', input?: object): Promise<T> {
  const response = await apiFetch(`${API_URL}/trainer${path}`, {
    method,
    cache: 'no-store',
    ...(input ? { body: JSON.stringify(input) } : {}),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message
    throw new GradesApiError(message ?? 'Request failed', response.status)
  }
  return body as T
}

export interface CompetencyInput {
  category: CompetencyCategory
  code: string
  title: string
  sourceReference: string | null
}

export interface OutcomeInput {
  number: number
  description: string
}

type Kind = 'competencies' | 'outcomes'

// The trainer is resolved from the session on the server.
export const competencySetupApi = {
  programs: () => request<{ data: SetupProgram[] }>('/competencies/programs'),
  structure: (programId: string) => request<ProgramStructure>(`/competencies/programs/${programId}`),
  impact: (programId: string) => request<ProgramImpact>(`/competencies/programs/${programId}/impact`),
  history: (programId: string, page: number) =>
    request<SetupHistory>(`/competencies/programs/${programId}/history?page=${page}`),
  reorder: (programId: string, competencies: { competencyId: string; outcomeIds: string[] }[]) =>
    request<ProgramStructure>(`/competencies/programs/${programId}/order`, 'PUT', { competencies }),
  createCompetency: (programId: string, input: CompetencyInput) =>
    request<ProgramStructure>(`/competencies/programs/${programId}/competencies`, 'POST', input),
  updateCompetency: (id: string, input: CompetencyInput & { expectedUpdatedAt: string }) =>
    request<ProgramStructure>(`/competencies/competencies/${id}`, 'PATCH', input),
  createOutcome: (competencyId: string, input: OutcomeInput) =>
    request<ProgramStructure>(`/competencies/competencies/${competencyId}/outcomes`, 'POST', input),
  updateOutcome: (id: string, input: OutcomeInput & { expectedUpdatedAt: string }) =>
    request<ProgramStructure>(`/competencies/outcomes/${id}`, 'PATCH', input),
  setActive: (kind: Kind, id: string, active: boolean) =>
    request<ProgramStructure>(`/competencies/${kind}/${id}/${active ? 'reactivate' : 'retire'}`, 'POST'),
  remove: (kind: Kind, id: string) => request<ProgramStructure>(`/competencies/${kind}/${id}`, 'DELETE'),
}

export const gradesApi = {
  batches: () => request<{ data: GradeBatch[] }>('/grades/batches'),
  matrix: (batchId: string) => request<GradeMatrix>(`/grades/batches/${batchId}/matrix`),
  trainee: (batchId: string, enrollmentId: string) =>
    request<{ attempts: Attempt[] }>(`/grades/batches/${batchId}/trainees/${enrollmentId}`),
  save: (batchId: string, results: ResultInput[]) =>
    request<GradeMatrix & { saved: number }>(`/grades/batches/${batchId}/results`, 'PUT', { results }),
}
