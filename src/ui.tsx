import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import clsx from 'clsx'

type Variant = 'ink' | 'line' | 'quiet' | 'danger'

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }>(
  function Button({ variant = 'line', className, ...props }, ref) {
    return (
      <button
        ref={ref}
        className={clsx(
          'inline-flex h-9 items-center justify-center gap-2 rounded-md px-3.5 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
          variant === 'ink' && 'bg-ink text-sheet hover:bg-ink-2',
          variant === 'line' && 'border border-rule bg-sheet text-ink hover:border-ink-2',
          variant === 'quiet' && 'text-ink-2 hover:bg-rule-2 hover:text-ink',
          variant === 'danger' && 'text-loss hover:bg-rule-2',
          className,
        )}
        {...props}
      />
    )
  },
)

/** Small uppercase monospace label used for section and field headings. */
export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('font-mono text-[10.5px] tracking-[0.14em] text-mute uppercase', className)}>{children}</div>
}

/** Section heading: index number + serif title, with an optional right-hand slot. */
export function SectionHead({ index, title, right }: { index: string; title: string; right?: ReactNode }) {
  return (
    <header className="mb-4 flex items-baseline gap-3 border-b border-rule pb-2">
      <span className="font-mono text-[11px] text-mute">{index}</span>
      <h2 className="font-display text-[26px] leading-none">{title}</h2>
      {right && <div className="ml-auto">{right}</div>}
    </header>
  )
}

export const field =
  'h-10 w-full rounded-md border border-rule bg-sheet px-3 text-[14px] text-ink outline-none placeholder:text-mute focus:border-ink-2'
