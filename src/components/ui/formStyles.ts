/** Shared form-control styles so every input, select and textarea matches. */
export const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-3 focus:ring-blue-100 aria-[invalid=true]:border-red-300'

/** Compact select for toolbars and property panels. */
export const compactSelectClass =
  'h-9 rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm text-slate-700 focus:border-blue-400 focus:outline-none focus:ring-3 focus:ring-blue-100'

/** Props that wire a control to its FormField error message. */
export function errorProps(id: string, error?: string) {
  return { 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-error` : undefined }
}
