import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Header from '../../../../components/layout/Header'
import Sidebar from '../../../../components/layout/Sidebar'
import Footer from '../../../../components/layout/Footer'
import GradingTab from './components/GradingTab'
import SetupTab from './components/SetupTab'

const TABS = [
  { id: 'grading', label: 'Grading' },
  { id: 'setup', label: 'Setup' },
] as const

/** The trainer's program lists and the grading of their batches. */
export default function TrainerGradesPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'setup' ? 'setup' : 'grading'
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const update = useCallback(
    (changes: Record<string, string | null>) => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value)
            else next.delete(key)
          }
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />
      <div className="relative flex min-h-0 flex-1">
        <Sidebar variant="trainer" />
        <main className="min-w-0 flex-1">
          <section className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-800">Training</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">Grades & Competencies</h1>
            <p className="mt-2 max-w-2xl text-slate-600">
              Set up what each of your programs assesses, then mark every trainee Competent or Not Yet Competent.
            </p>
            <div role="tablist" aria-label="Grades and competencies" className="mb-6 mt-6 flex gap-2 border-b border-slate-200">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => update({ tab: item.id })}
                  className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === item.id ? 'border-blue-900 text-blue-900' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {tab === 'grading' ? (
              <GradingTab batchId={params.get('batch') ?? ''} search={params.get('q') ?? ''} onChange={update} onToast={setToast} />
            ) : (
              <SetupTab programId={params.get('program') ?? ''} onProgramChange={(id) => update({ program: id })} onToast={setToast} />
            )}
          </section>
        </main>
      </div>
      <Footer />
      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-[60] bg-gray-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}
