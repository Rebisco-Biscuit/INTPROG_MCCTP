import { History } from 'lucide-react'
import {
  COMPETENCY_RESULT_LABELS,
  METHOD_LABELS,
  STATUS_WORDS,
  type GradeMatrix,
  type MatrixTrainee,
  type OutcomeResultStatus,
} from '../../../../../types/grades.type'
import { enumLabel } from '../../../../../components/trainee-information/format'
import { CATEGORY_LABELS } from '../../../../../types/competency.type'
import ProgressBar from './ProgressBar'
import { CATEGORY_LOOK } from '../../shared/category-looks'
import { RESULT_LOOK, STATUS_LOOK } from './grade-looks'
import { cardClass, primaryButtonClass } from '../../shared/form-styles'

const LEGEND: OutcomeResultStatus[] = ['PASSED', 'FAILED', 'PENDING', 'NOT_YET_ASSESSED']
const checkboxClass = 'h-4 w-4 shrink-0 accent-blue-900'

interface GradeTableProps {
  matrix: GradeMatrix
  trainees: MatrixTrainee[]
  picked: string[]
  onPick: (ids: string[]) => void
  onGrade: (ids: string[], outcomeId?: string) => void
  onHistory: (trainee: MatrixTrainee) => void
}

/** Trainees down the side, learning outcomes across, grouped by competency. */
export default function GradeTable({ matrix, trainees, picked, onPick, onGrade, onHistory }: GradeTableProps) {
  const columns = matrix.competencies
  const canGrade = matrix.batch.canGrade
  const gradable = trainees.filter((t) => t.enrollmentStatus === 'ENROLLED')
  const results = new Map(matrix.results.map((r) => [`${r.enrollmentId}:${r.outcomeId}`, r]))
  const hasOutcomes = columns.some((c) => c.outcomes.length > 0)

  return (
    <section aria-label="Grade sheet" className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="font-semibold text-slate-900">Grade sheet</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {trainees.length} {trainees.length === 1 ? 'trainee' : 'trainees'}
            {canGrade && hasOutcomes && ' · Select a result to grade it, or tick several trainees'}
          </p>
        </div>
        {canGrade && hasOutcomes && (
          <button type="button" disabled={picked.length === 0} onClick={() => onGrade(picked)} className={primaryButtonClass}>
            Grade selected ({picked.length})
          </button>
        )}
      </div>

      <ul aria-label="Legend" className="flex flex-wrap gap-x-6 gap-y-2 border-b border-slate-200 px-5 py-3">
        {LEGEND.map((status) => {
          const { icon: Icon, classes } = STATUS_LOOK[status]
          const words = STATUS_WORDS[status]
          return (
            <li key={status} className="flex items-center gap-2 text-xs text-slate-600">
              <span className={`flex h-5 w-5 items-center justify-center border ${classes}`}>
                <Icon size={12} aria-hidden="true" />
              </span>
              {status === 'FAILED' ? `${words.short}: ${words.long}` : words.long}
            </li>
          )
        })}
      </ul>

      <div className="relative max-h-[70vh] overflow-auto">
        <table className="w-full border-separate border-spacing-0 text-left text-sm">
          <thead className="sticky top-0 z-20">
            <tr>
              <th
                rowSpan={2}
                scope="col"
                className="sticky left-0 z-10 w-44 min-w-44 border-b border-r border-slate-200 bg-slate-50 px-4 py-3 align-bottom sm:w-72 sm:min-w-72 sm:px-5"
              >
                <label className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  {canGrade && (
                    <input
                      type="checkbox"
                      className={checkboxClass}
                      aria-label="Select every enrolled trainee shown"
                      checked={gradable.length > 0 && gradable.every((t) => picked.includes(t.enrollmentId))}
                      onChange={(e) => onPick(e.target.checked ? gradable.map((t) => t.enrollmentId) : [])}
                    />
                  )}
                  Trainee
                </label>
              </th>
              {columns.map((c) => (
                <th
                  key={c.id}
                  colSpan={c.outcomes.length + 1}
                  scope="colgroup"
                  className="border-b border-r border-slate-200 bg-slate-50 px-4 py-3 align-top font-normal"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 text-xs font-semibold ${CATEGORY_LOOK[c.category].tag}`}>
                      {CATEGORY_LABELS[c.category]}
                    </span>
                    <span className="font-mono text-xs text-slate-500">{c.code}</span>
                  </span>
                  <span className="mt-1.5 block min-w-32 text-sm font-semibold text-slate-900">{c.title}</span>
                </th>
              ))}
            </tr>
            <tr>
              {columns.flatMap((c) => [
                ...c.outcomes.map((o) => (
                  <th
                    key={o.id}
                    scope="col"
                    title={o.description}
                    className="min-w-40 border-b border-slate-200 bg-white px-3 py-2.5 align-top font-normal"
                  >
                    <span className="block text-xs font-semibold text-slate-700">Outcome {o.number}</span>
                    <span className="mt-0.5 line-clamp-2 max-w-48 text-xs text-slate-500">{o.description}</span>
                  </th>
                )),
                <th
                  key={`${c.id}-result`}
                  scope="col"
                  className="min-w-36 border-b border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-center align-top text-xs font-semibold text-slate-700"
                >
                  Result
                </th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {trainees.map((t) => {
              const enrolled = t.enrollmentStatus === 'ENROLLED'
              const selected = picked.includes(t.enrollmentId)
              const rowTone = selected ? 'bg-blue-50' : 'bg-white group-hover:bg-slate-50'
              const { overall, byCategory } = t.progress
              return (
                <tr key={t.enrollmentId} className="group">
                  <th scope="row" className={`sticky left-0 z-10 border-b border-r border-slate-200 px-4 py-4 align-top font-normal sm:px-5 ${rowTone}`}>
                    <label className="flex items-start gap-3">
                      {canGrade && (
                        <input
                          type="checkbox"
                          className={`mt-0.5 ${checkboxClass}`}
                          aria-label={`Select ${t.name}`}
                          disabled={!enrolled}
                          checked={selected}
                          onChange={(e) =>
                            onPick(e.target.checked ? [...picked, t.enrollmentId] : picked.filter((id) => id !== t.enrollmentId))
                          }
                        />
                      )}
                      <span className="min-w-0">
                        <span className="block font-semibold text-slate-900">{t.name}</span>
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {t.systemId}
                          {!enrolled && ` · ${enumLabel(t.enrollmentStatus)}`}
                        </span>
                      </span>
                    </label>
                    <div className={canGrade ? 'sm:pl-7' : ''}>
                      <p className="mt-3 text-xs text-slate-600">
                        <span className="font-semibold text-slate-900">
                          {overall.competenciesDone}/{overall.competenciesTotal}
                        </span>{' '}
                        competencies
                      </p>
                      <ProgressBar done={overall.competenciesDone} total={overall.competenciesTotal} className="mt-1.5" />
                      <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        {byCategory
                          .filter((c) => c.competenciesTotal > 0)
                          .map((c) => (
                            <div key={c.category}>
                              <dt className="text-slate-500">{CATEGORY_LABELS[c.category]}</dt>
                              <dd className="text-slate-800">
                                <span className="font-semibold">
                                  {c.competenciesDone}/{c.competenciesTotal}
                                </span>
                                <span className="sr-only"> competencies,</span>
                                <span className="block text-slate-500">
                                  {c.outcomesDone}/{c.outcomesTotal}
                                  <abbr title="learning outcomes" className="ml-1 no-underline">
                                    LO
                                  </abbr>
                                </span>
                              </dd>
                            </div>
                          ))}
                      </dl>
                      <button
                        type="button"
                        aria-label={`Assessment history of ${t.name}`}
                        onClick={() => onHistory(t)}
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 hover:underline"
                      >
                        <History size={13} aria-hidden="true" />
                        History
                      </button>
                    </div>
                  </th>
                  {columns.flatMap((c) => [
                    ...c.outcomes.map((o) => {
                      const result = results.get(`${t.enrollmentId}:${o.id}`)
                      const status = result?.status ?? 'NOT_YET_ASSESSED'
                      const { icon: Icon, classes } = STATUS_LOOK[status]
                      const words = STATUS_WORDS[status]
                      return (
                        <td key={o.id} className={`border-b border-slate-100 px-3 py-4 align-top ${rowTone}`}>
                          <button
                            type="button"
                            title={`${words.long}. ${o.description}`}
                            aria-label={`${t.name}, ${c.code} outcome ${o.number}: ${words.long}`}
                            onClick={() => onGrade([t.enrollmentId], o.id)}
                            className={`flex h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap border px-3 text-sm font-semibold transition hover:border-blue-900 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-blue-900 ${classes}`}
                          >
                            <Icon size={15} aria-hidden="true" />
                            {words.short}
                          </button>
                          {result?.method && (
                            <span className="mt-1.5 block text-center text-xs text-slate-500">{METHOD_LABELS[result.method]}</span>
                          )}
                        </td>
                      )
                    }),
                    <td key={`${c.id}-result`} className="border-b border-r border-slate-200 bg-slate-50 px-3 py-4 text-center align-top">
                      {(() => {
                        const value = t.progress.competencies.find((x) => x.competencyId === c.id)?.result ?? 'NO_OUTCOMES'
                        return (
                          <span className={`flex min-h-11 items-center justify-center px-2 py-1 text-xs font-semibold ${RESULT_LOOK[value]}`}>
                            <span className="sr-only">{c.code} result: </span>
                            {COMPETENCY_RESULT_LABELS[value]}
                          </span>
                        )
                      })()}
                    </td>,
                  ])}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
