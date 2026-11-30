export const inputClass =
  'w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-900 disabled:bg-slate-100'
export const labelClass = 'mb-1 block text-xs font-medium text-slate-600'
export const linkClass = 'text-xs font-semibold text-blue-800 hover:underline disabled:cursor-not-allowed disabled:text-slate-300 disabled:no-underline'

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.'
}
