import { useEffect, useState } from 'react'
import { Check, Clock, Minus, X } from 'lucide-react'
import { gradesApi } from '../../../../../api/users/trainer-grades.api'
import {
  CATEGORY_LABELS,
  COMPETENCY_RESULT_LABELS,
  METHOD_LABELS,
  STATUS_WORDS,
  type CompetencyResult,
  type GradeBatch,
  type GradeMatrix,
  type MatrixTrainee,
  type OutcomeResultStatus,
} from '../../../../../types/grades.type'
import { enumLabel } from '../../../../../components/trainee-information/format'
import HistoryDialog from './HistoryDialog'
import ResultDialog from './ResultDialog'
import { errorText, inputClass, labelClass } from './form-styles'

const LOOK: Record<OutcomeResultStatus, { icon: typeof Check; classes: string }> = {
  PASSED: { icon: Check, classes: 'border-green-300 bg-green-50 text-green-800' },
  FAILED: { icon: X, classes: 'border-red-300 bg-red-50 text-red-800' },
  PENDING: { icon: Clock, classes: 'border-amber-300 bg-amber-50 text-amber-800' },
  NOT_YET_ASSESSED: { icon: Minus, classes: 'border-slate-200 bg-white text-slate-500' },
}

const RESULT_TEXT: Record<CompetencyResult, string> = {
  COMPETENT: 'text-green-800',
  NOT_YET_COMPETENT: 'text-red-800',
  IN_PROGRESS: 'text-amber-800',
  NOT_ASSESSED: 'text-slate-500',
  NO_OUTCOMES: 'text-slate-400',
}

interface GradingTabProps {
  batchId: string
  search: string
  onChange: (changes: Record<string, string | null>) => void
  onToast: (message: string) => void
}

export default function GradingTab({ batchId, search, onChange, onToast }: GradingTabProps) {
  const [batches, setBatches] = useState<GradeBatch[] | null>(null)
  const [matrix, setMatrix] = useState<GradeMatrix | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [picked, setPicked] = useState<string[]>([])
  const [dialog, setDialog] = useState<{ ids: string[]; outcomeId?: string } | null>(null)
  const [historyOf, setHistoryOf] = useState<MatrixTrainee | null>(null)

  useEffect(() => {
    let active = true
    gradesApi
      .batches()
      .then((r) => active && setBatches(r.data))
      .catch((e: unknown) => active && setError(errorText(e)))
    return () => {
      active = false
    }
  }, [version])

  const selected = batchId || batches?.[0]?.id || ''

  useEffect(() => {
    if (!selected) return
    let active = true
    setError(null)
    setPicked([])
    gradesApi
      .matrix(selected)
      .then((r) => active && setMatrix(r))
      .catch((e: unknown) => active && setError(errorText(e)))
    return () => {
      active = false
    }
  }, [selected, version])

  if (error) {
    return (
      <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p>{error}</p>
        <button type="button" className="mt-2 font-semibold hover:underline" onClick={() => setVersion((v) => v + 1)}>
          Retry
        </button>
      </div>
    )
  }
  if (!batches) return <p className="text-sm text-slate-500">Loading your batches...</p>
  if (batches.length === 0) {
    return (
      <p className="border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        No batch to grade. A batch appears here once it is ongoing.
      </p>
    )
  }

  const current = matrix?.batch.id === selected ? matrix : null
  const term = search.trim().toLowerCase()
  const shown: MatrixTrainee[] =
    current?.trainees.filter((t) => `${t.name} ${t.systemId ?? ''}`.toLowerCase().includes(term)) ?? []
  const gradable = shown.filter((t) => t.enrollmentStatus === 'ENROLLED')
  const results = new Map(current?.results.map((r) => [`${r.enrollmentId}:${r.outcomeId}`, r]))
  const columns = current?.competencies ?? []
  const hasOutcomes = columns.some((c) => c.outcomes.length > 0)
  // A batch opened from the address may not be in the list. Show it by name.
  const options =
    current && !batches.some((b) => b.id === selected) ? [current.batch, ...batches] : batches

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4">
        <label className="block w-full max-w-sm">
          <span className={labelClass}>Batch</span>
          <select value={selected} onChange={(e) => onChange({ batch: e.target.value, q: null })} className={inputClass}>
            {!options.some((b) => b.id === selected) && <option value={selected}>Loading...</option>}
            {options.map((b) => (
              <option key={b.id} value={b.id}>
                {b.batchName} · {b.programName} ({enumLabel(b.status)})
              </option>
            ))}
          </select>
        </label>
        <label className="block w-full max-w-xs">
          <span className={labelClass}>Find a trainee</span>
          <input value={search} onChange={(e) => onChange({ q: e.target.value || null })} placeholder="Name or system ID" className={inputClass} />
        </label>
        {current?.batch.canGrade && hasOutcomes && (
          <button
            type="button"
            disabled={picked.length === 0}
            onClick={() => setDialog({ ids: picked })}
            className="bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-950 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Grade selected ({picked.length})
          </button>
        )}
      </div>

      {!current && <p className="text-sm text-slate-500">Loading the grade sheet...</p>}
      {current && !current.batch.canGrade && (
        <p className="border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
          This batch is {current.batch.status.toLowerCase()}. The results are read only.
        </p>
      )}
      {current && !hasOutcomes && (
        <p className="border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          This program has no active learning outcome yet.{' '}
          <button type="button" className="font-semibold text-blue-800 underline" onClick={() => onChange({ tab: 'setup' })}>
            Set up the program
          </button>
        </p>
      )}
      {current && columns.length > 0 && shown.length === 0 && (
        <p className="border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          {term ? 'No trainee matches.' : 'This batch has no enrolled trainee.'}
        </p>
      )}

      {current && columns.length > 0 && shown.length > 0 && (
        <>
          <p className="text-sm text-slate-600">
            Batch: {current.totals.competenciesDone} of {current.totals.competenciesTotal} competencies and{' '}
            {current.totals.outcomesDone} of {current.totals.outcomesTotal} outcomes Competent, over{' '}
            {current.totals.trainees} enrolled.
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
            {current.totals.byCategory
              .filter((c) => c.competenciesTotal > 0)
              .map((c) => (
                <li key={c.category}>
                  <span className="font-semibold">{CATEGORY_LABELS[c.category]}:</span> {c.competenciesDone}/
                  {c.competenciesTotal} competencies, {c.outcomesDone}/{c.outcomesTotal} outcomes
                </li>
              ))}
          </ul>
          <div className="relative max-h-[70vh] overflow-auto border border-slate-200 bg-white">
            <table className="border-separate border-spacing-0 text-left text-sm">
              <thead className="text-xs text-slate-600">
                <tr>
                  <th rowSpan={2} scope="col" className="sticky left-0 z-20 min-w-40 border-b border-r border-slate-200 bg-slate-50 px-3 py-2 sm:min-w-56">
                    <label className="flex items-center gap-2">
                      {current.batch.canGrade && (
                        <input
                          type="checkbox"
                          aria-label="Select every enrolled trainee shown"
                          checked={gradable.length > 0 && gradable.every((t) => picked.includes(t.enrollmentId))}
                          onChange={(e) => setPicked(e.target.checked ? gradable.map((t) => t.enrollmentId) : [])}
                        />
                      )}
                      Trainee
                    </label>
                  </th>
                  {columns.map((c) => (
                    <th key={c.id} colSpan={c.outcomes.length + 1} scope="colgroup" title={c.title} className="border-b border-r border-slate-200 bg-slate-50 px-3 py-2">
                      <span className="block uppercase tracking-wide text-slate-400">{CATEGORY_LABELS[c.category]}</span>
                      <span className="font-mono text-slate-800">{c.code}</span>
                    </th>
                  ))}
                </tr>
                <tr>
                  {columns.flatMap((c) => [
                    ...c.outcomes.map((o) => (
                      <th key={o.id} scope="col" title={o.description} className="min-w-28 border-b border-slate-200 bg-slate-50 px-2 py-1 font-semibold">
                        {o.number}
                        <span className="sr-only">. {o.description}</span>
                      </th>
                    )),
                    <th key={`${c.id}-result`} scope="col" className="min-w-28 border-b border-r border-slate-200 bg-slate-100 px-2 py-1 font-semibold">
                      Result
                    </th>,
                  ])}
                </tr>
              </thead>
              <tbody>
                {shown.map((t) => (
                  <tr key={t.enrollmentId}>
                    <th scope="row" className="sticky left-0 z-10 border-b border-r border-slate-200 bg-white px-3 py-2 font-normal">
                      <label className="flex items-start gap-2">
                        {current.batch.canGrade && (
                          <input
                            type="checkbox"
                            className="mt-1"
                            aria-label={`Select ${t.name}`}
                            disabled={t.enrollmentStatus !== 'ENROLLED'}
                            checked={picked.includes(t.enrollmentId)}
                            onChange={(e) =>
                              setPicked((list) =>
                                e.target.checked ? [...list, t.enrollmentId] : list.filter((id) => id !== t.enrollmentId),
                              )
                            }
                          />
                        )}
                        <span>
                          <span className="block font-medium text-slate-900">{t.name}</span>
                          <span className="block text-xs text-slate-500">
                            {t.systemId}
                            {t.enrollmentStatus !== 'ENROLLED' && ` · ${enumLabel(t.enrollmentStatus)}`}
                          </span>
                          <span className="block text-xs text-slate-600">
                            {t.progress.overall.competenciesDone}/{t.progress.overall.competenciesTotal} competencies
                          </span>
                          {t.progress.byCategory
                            .filter((c) => c.competenciesTotal > 0)
                            .map((c) => (
                              <span key={c.category} className="block text-xs text-slate-500">
                                {CATEGORY_LABELS[c.category]}: {c.competenciesDone}/{c.competenciesTotal} comp.,{' '}
                                {c.outcomesDone}/{c.outcomesTotal} outcomes
                              </span>
                            ))}
                        </span>
                      </label>
                      <button
                        type="button"
                        aria-label={`Assessment history of ${t.name}`}
                        onClick={() => setHistoryOf(t)}
                        className="mt-1 text-xs font-semibold text-blue-800 hover:underline"
                      >
                        History
                      </button>
                    </th>
                    {columns.flatMap((c) => [
                      ...c.outcomes.map((o) => {
                        const result = results.get(`${t.enrollmentId}:${o.id}`)
                        const status = result?.status ?? 'NOT_YET_ASSESSED'
                        const { icon: Icon, classes } = LOOK[status]
                        const words = STATUS_WORDS[status]
                        return (
                          <td key={o.id} className="border-b border-slate-100 px-2 py-2 align-top">
                            <button
                              type="button"
                              title={words.long}
                              aria-label={`${t.name}, ${c.code} outcome ${o.number}: ${words.long}`}
                              onClick={() => setDialog({ ids: [t.enrollmentId], outcomeId: o.id })}
                              className={`flex w-full items-center justify-center gap-1 whitespace-nowrap border px-2 py-1.5 text-xs font-semibold hover:border-blue-900 ${classes}`}
                            >
                              <Icon size={13} aria-hidden="true" />
                              {words.short}
                            </button>
                            {result?.method && <span className="mt-0.5 block text-center text-[10px] text-slate-400">{METHOD_LABELS[result.method]}</span>}
                          </td>
                        )
                      }),
                      <td key={`${c.id}-result`} className="border-b border-r border-slate-100 bg-slate-50 px-2 py-2 align-top text-center">
                        {(() => {
                          const found = t.progress.competencies.find((x) => x.competencyId === c.id)
                          const value = found?.result ?? 'NO_OUTCOMES'
                          return (
                            <span className={`text-xs font-semibold ${RESULT_TEXT[value]}`}>
                              <span className="sr-only">{c.code} result: </span>
                              {COMPETENCY_RESULT_LABELS[value]}
                            </span>
                          )
                        })()}
                      </td>,
                    ])}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {current && historyOf && (
        <HistoryDialog batchId={current.batch.id} trainee={historyOf} onClose={() => setHistoryOf(null)} />
      )}

      {current && dialog && (
        <ResultDialog
          matrix={current}
          trainees={current.trainees.filter((t) => dialog.ids.includes(t.enrollmentId))}
          outcomeId={dialog.outcomeId}
          onClose={() => {
            setDialog(null)
            setVersion((v) => v + 1)
          }}
          onSaved={(next, saved) => {
            setMatrix(next)
            setDialog(null)
            setPicked([])
            onToast(saved === 0 ? 'Nothing changed.' : `Saved ${saved} ${saved === 1 ? 'result' : 'results'}.`)
          }}
        />
      )}
    </div>
  )
}
