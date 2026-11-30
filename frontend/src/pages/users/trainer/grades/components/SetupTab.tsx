import { useEffect, useState } from 'react'
import { competencySetupApi } from '../../../../../api/users/trainer-grades.api'
import {
  CATEGORY_LABELS,
  type CompetencyCategory,
  type ProgramStructure,
  type SetupCompetency,
  type SetupHistory,
  type SetupHistoryEntry,
  type SetupOutcome,
  type SetupProgram,
} from '../../../../../types/grades.type'
import FormDialog from './FormDialog'
import { CompetencyDialog, OutcomeDialog } from './SetupDialogs'
import { errorText, inputClass, labelClass, linkClass } from './form-styles'

const PAST = { retire: 'Retired', reactivate: 'Reactivated', delete: 'Deleted' }

type Dialog =
  | { kind: 'competency'; category: CompetencyCategory; competency?: SetupCompetency }
  | { kind: 'outcome'; competency: SetupCompetency; outcome?: SetupOutcome }
  | { kind: 'confirm'; title: string; message: string; label: string; run: () => Promise<ProgramStructure>; done: string }

function historyText(entry: SetupHistoryEntry): string {
  const values = entry.newValues ?? entry.oldValues ?? {}
  const what =
    entry.entityType === 'COMPETENCY'
      ? `competency ${String(values.code ?? '')}`
      : `outcome ${String(values.competency ?? '')} ${String(values.number ?? '')}`
  return `${entry.changeType.charAt(0)}${entry.changeType.slice(1).toLowerCase()} ${what}`
}

interface SetupTabProps {
  programId: string
  onProgramChange: (id: string) => void
  onToast: (message: string) => void
}

export default function SetupTab({ programId, onProgramChange, onToast }: SetupTabProps) {
  const [programs, setPrograms] = useState<SetupProgram[] | null>(null)
  const [structure, setStructure] = useState<ProgramStructure | null>(null)
  const [history, setHistory] = useState<SetupHistory | null>(null)
  const [historyPage, setHistoryPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    competencySetupApi
      .programs()
      .then((r) => active && setPrograms(r.data))
      .catch((e: unknown) => active && setError(errorText(e)))
    return () => {
      active = false
    }
  }, [version])

  const selected = programId || programs?.[0]?.id || ''

  useEffect(() => {
    if (!selected) return
    let active = true
    setError(null)
    competencySetupApi
      .structure(selected)
      .then((r) => active && setStructure(r))
      .catch((e: unknown) => active && setError(errorText(e)))
    return () => {
      active = false
    }
  }, [selected, version])

  useEffect(() => {
    if (!selected) return
    let active = true
    competencySetupApi
      .history(selected, historyPage)
      .then((r) => active && setHistory(r))
      .catch(() => active && setHistory(null))
    return () => {
      active = false
    }
  }, [selected, historyPage, version, structure])

  const current = structure?.program.id === selected ? structure : null

  function saved(next: ProgramStructure, message: string) {
    setStructure(next)
    setDialog(null)
    setActionError(null)
    setHistoryPage(1)
    onToast(message)
  }

  /** Who a change affects, once grading of this program has started. */
  async function impactText(): Promise<string | null> {
    const impact = await competencySetupApi.impact(selected)
    if (!impact.gradingStarted) return null
    return `Grading has started. This list is shared: ${impact.trainees} enrolled ${impact.trainees === 1 ? 'trainee' : 'trainees'} in ${impact.batches} ongoing ${impact.batches === 1 ? 'batch' : 'batches'} are affected.`
  }

  async function open(next: Dialog) {
    setActionError(null)
    try {
      setWarning(await impactText())
      setDialog(next)
    } catch (e) {
      setActionError(errorText(e))
    }
  }

  async function runConfirm() {
    if (dialog?.kind !== 'confirm') return
    setBusy(true)
    try {
      saved(await dialog.run(), dialog.done)
    } catch (e) {
      setActionError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  async function move(competencyId: string, outcomeId: string | null, step: -1 | 1) {
    if (!current) return
    const categories = current.categories.map((c) => ({ ...c, competencies: [...c.competencies] }))
    for (const group of categories) {
      const index = group.competencies.findIndex((c) => c.id === competencyId)
      if (index < 0) continue
      if (outcomeId === null) {
        const list = group.competencies
        ;[list[index], list[index + step]] = [list[index + step], list[index]]
      } else {
        const outcomes = [...group.competencies[index].outcomes]
        const at = outcomes.findIndex((o) => o.id === outcomeId)
        ;[outcomes[at], outcomes[at + step]] = [outcomes[at + step], outcomes[at]]
        group.competencies[index] = { ...group.competencies[index], outcomes }
      }
    }
    setBusy(true)
    setActionError(null)
    try {
      const order = categories.flatMap((g) =>
        g.competencies.map((c) => ({ competencyId: c.id, outcomeIds: c.outcomes.map((o) => o.id) })),
      )
      saved(await competencySetupApi.reorder(selected, order), 'Order saved.')
    } catch (e) {
      setActionError(errorText(e))
      setVersion((v) => v + 1)
    } finally {
      setBusy(false)
    }
  }

  function confirmChange(kind: 'competencies' | 'outcomes', id: string, name: string, action: 'retire' | 'reactivate' | 'delete') {
    const word = action.charAt(0).toUpperCase() + action.slice(1)
    void open({
      kind: 'confirm',
      title: `${word} ${name}?`,
      message:
        action === 'retire'
          ? 'It is hidden from new grading and from the progress totals. Old results are kept, and you can reactivate it.'
          : action === 'delete'
            ? 'This removes it from the list. It has no results.'
            : 'It returns to grading and to the progress totals.',
      label: word,
      run: () =>
        action === 'delete' ? competencySetupApi.remove(kind, id) : competencySetupApi.setActive(kind, id, action === 'reactivate'),
      done: `${PAST[action]} ${name}.`,
    })
  }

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
  if (!programs) return <p className="text-sm text-slate-500">Loading your programs...</p>
  if (programs.length === 0) {
    return (
      <p className="border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        No program yet. Programs appear here once you are assigned to a batch.
      </p>
    )
  }

  const empty = current?.categories.every((c) => c.competencies.length === 0)

  return (
    <div className="space-y-6">
      <label className="block max-w-md">
        <span className={labelClass}>Program</span>
        <select
          value={selected}
          onChange={(e) => {
            setHistoryPage(1)
            onProgramChange(e.target.value)
          }}
          className={inputClass}
        >
          {programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.programCode})
            </option>
          ))}
        </select>
      </label>

      {actionError && !dialog && (
        <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionError}
        </p>
      )}
      {!current && <p className="text-sm text-slate-500">Loading the list...</p>}
      {current && empty && (
        <p className="border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
          Nothing is set up for this program yet. Add its first competency under a category below.
        </p>
      )}

      {current?.categories.map((group) => (
        <section key={group.category} className="border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="font-semibold text-slate-900">{CATEGORY_LABELS[group.category]} competencies</h2>
            <button type="button" className={linkClass} onClick={() => void open({ kind: 'competency', category: group.category })}>
              + Add competency
            </button>
          </div>
          {group.competencies.length === 0 && <p className="px-4 py-3 text-sm text-slate-500">None yet.</p>}
          <ul className="divide-y divide-slate-100">
            {group.competencies.map((c, index) => (
              <li key={c.id} className="px-4 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`font-semibold ${c.active ? 'text-slate-900' : 'text-slate-400'}`}>
                      <span className="font-mono">{c.code}</span> {c.title}
                      {!c.active && <span className="ml-2 border border-slate-300 px-1.5 text-xs">Retired</span>}
                    </p>
                    {c.sourceReference && <p className="text-xs text-slate-500">Source: {c.sourceReference}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" aria-label={`Move ${c.code} up`} className={linkClass} disabled={busy || index === 0} onClick={() => void move(c.id, null, -1)}>
                      Up
                    </button>
                    <button type="button" aria-label={`Move ${c.code} down`} className={linkClass} disabled={busy || index === group.competencies.length - 1} onClick={() => void move(c.id, null, 1)}>
                      Down
                    </button>
                    <button type="button" className={linkClass} onClick={() => void open({ kind: 'competency', category: c.category, competency: c })}>
                      Edit
                    </button>
                    <button type="button" className={linkClass} onClick={() => confirmChange('competencies', c.id, c.code, c.active ? 'retire' : 'reactivate')}>
                      {c.active ? 'Retire' : 'Reactivate'}
                    </button>
                    <button
                      type="button"
                      className={linkClass}
                      disabled={c.results > 0}
                      title={c.results > 0 ? 'It has results. Retire it instead.' : undefined}
                      onClick={() => confirmChange('competencies', c.id, c.code, 'delete')}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <ol className="mt-3 space-y-2 border-l border-slate-200 pl-4">
                  {c.outcomes.map((o, at) => (
                    <li key={o.id} className="flex flex-wrap items-start justify-between gap-2 text-sm">
                      <p className={`min-w-0 ${o.active ? 'text-slate-700' : 'text-slate-400'}`}>
                        <span className="font-semibold">{o.number}.</span> {o.description}
                        {!o.active && <span className="ml-2 border border-slate-300 px-1.5 text-xs">Retired</span>}
                        {o.results > 0 && <span className="ml-2 text-xs text-slate-400">has results</span>}
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <button type="button" aria-label={`Move outcome ${o.number} of ${c.code} up`} className={linkClass} disabled={busy || at === 0} onClick={() => void move(c.id, o.id, -1)}>
                          Up
                        </button>
                        <button type="button" aria-label={`Move outcome ${o.number} of ${c.code} down`} className={linkClass} disabled={busy || at === c.outcomes.length - 1} onClick={() => void move(c.id, o.id, 1)}>
                          Down
                        </button>
                        <button type="button" className={linkClass} onClick={() => void open({ kind: 'outcome', competency: c, outcome: o })}>
                          Edit
                        </button>
                        <button type="button" className={linkClass} onClick={() => confirmChange('outcomes', o.id, `outcome ${o.number}`, o.active ? 'retire' : 'reactivate')}>
                          {o.active ? 'Retire' : 'Reactivate'}
                        </button>
                        <button
                          type="button"
                          className={linkClass}
                          disabled={o.results > 0}
                          title={o.results > 0 ? 'It has results. Retire it instead.' : undefined}
                          onClick={() => confirmChange('outcomes', o.id, `outcome ${o.number}`, 'delete')}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
                {c.active && (
                  <button type="button" className={`mt-3 ${linkClass}`} onClick={() => void open({ kind: 'outcome', competency: c })}>
                    + Add learning outcome
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {history && history.total > 0 && (
        <section className="border border-slate-200 bg-white p-4">
          <h2 className="font-semibold text-slate-900">Setup history</h2>
          <ol className="mt-3 divide-y divide-slate-100 text-sm">
            {history.data.map((entry) => (
              <li key={entry.id} className="py-2">
                <p className="text-slate-800">{historyText(entry)}</p>
                <p className="text-xs text-slate-500">
                  {entry.changedBy} · {new Date(entry.changedAt).toLocaleString('en-PH')}
                </p>
              </li>
            ))}
          </ol>
          {history.totalPages > 1 && (
            <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
              <button type="button" className={linkClass} disabled={history.page <= 1} onClick={() => setHistoryPage((p) => p - 1)}>
                Newer
              </button>
              Page {history.page} of {history.totalPages}
              <button type="button" className={linkClass} disabled={history.page >= history.totalPages} onClick={() => setHistoryPage((p) => p + 1)}>
                Older
              </button>
            </div>
          )}
        </section>
      )}

      {dialog?.kind === 'competency' && (
        <CompetencyDialog
          programId={selected}
          category={dialog.category}
          competency={dialog.competency}
          warning={warning}
          onClose={() => setDialog(null)}
          onSaved={saved}
        />
      )}
      {dialog?.kind === 'outcome' && (
        <OutcomeDialog competency={dialog.competency} outcome={dialog.outcome} warning={warning} onClose={() => setDialog(null)} onSaved={saved} />
      )}
      {dialog?.kind === 'confirm' && (
        <FormDialog
          title={dialog.title}
          dirty={false}
          saving={busy}
          error={actionError}
          saveLabel={dialog.label}
          onSave={() => void runConfirm()}
          onClose={() => {
            setDialog(null)
            setActionError(null)
            setVersion((v) => v + 1)
          }}
        >
          <p className="text-sm text-slate-700">{dialog.message}</p>
          {warning && <p className="border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{warning}</p>}
        </FormDialog>
      )}
    </div>
  )
}
