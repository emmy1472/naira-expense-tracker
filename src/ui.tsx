import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import clsx from 'clsx'

type Tone = 'lime' | 'pink' | 'sun' | 'sky' | 'violet' | 'plain' | 'ink'

const TONES: Record<Tone, string> = {
  lime: 'bg-lime text-[#111]',
  pink: 'bg-pink text-[#111]',
  sun: 'bg-sun text-[#111]',
  sky: 'bg-sky text-[#111]',
  violet: 'bg-violet text-[#111]',
  plain: 'bg-card text-text',
  ink: 'bg-line text-bg',
}

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }>(function Button(
  { tone = 'plain', className, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={clsx(
        'press inline-flex h-10 items-center justify-center gap-2 rounded-lg border-[2.5px] border-line px-4 text-[14px] font-bold shadow-[var(--shadow-hard-sm)] disabled:cursor-not-allowed disabled:opacity-50',
        TONES[tone],
        className,
      )}
      {...props}
    />
  )
})

export function Tag({ tone = 'sun', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={clsx('inline-block rounded-md border-2 border-line px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase', TONES[tone], className)}>
      {children}
    </span>
  )
}

export const field =
  'h-11 w-full rounded-lg border-[2.5px] border-line bg-card px-3 text-[15px] font-medium text-text outline-none placeholder:text-dim focus:shadow-[var(--shadow-hard-sm)]'
