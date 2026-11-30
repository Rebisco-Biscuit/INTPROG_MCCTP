import type { Attempt } from '../../../../../types/grades.type'

/** One assessment attempt: what was recorded, by whom and when. */
export default function AttemptItem({ attempt, summary }: { attempt: Attempt; summary: string }) {
  return (
    <li className="py-2">
      <p className="font-medium text-slate-800">{summary}</p>
      <p className="text-xs text-slate-500">
        {attempt.assessedBy} · {new Date(attempt.assessedAt).toLocaleString('en-PH')}
      </p>
      {attempt.remarks && <p className="break-words text-slate-600">{attempt.remarks}</p>}
      {attempt.reason && <p className="break-words text-amber-700">Reason for the change: {attempt.reason}</p>}
    </li>
  )
}
