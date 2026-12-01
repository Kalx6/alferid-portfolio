export const inputBase =
  'w-full border bg-surface-raised/40 px-4 py-3 text-sm text-foreground placeholder:text-muted/60 focus:border-highlight/60'

export function fieldProps(id, error, extra = '') {
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
    className: `${inputBase} ${error ? 'border-red-400/70' : 'border-line'} ${extra}`.trim(),
  }
}

export default function FormField({ id, label, required, hint, error, className = '', children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[10px] uppercase tracking-[0.14em] text-foreground/80">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {hint && <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>}
      <div className="mt-2">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  )
}
