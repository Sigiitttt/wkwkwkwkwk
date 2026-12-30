import React from 'react'

/**
 * Shared HUD primitives so every floating panel (header islands, telemetry, debug, camera, dock)
 * uses the same glass surface, spacing and typography.
 */

/** Frosted-glass surface used by all floating panels. */
export const hudGlass =
  'bg-[#09090b]/55 border border-white/[0.11] backdrop-blur-xl shadow-[0_10px_36px_rgba(0,0,0,0.38)]'

/** One "label ........ value" line. */
export function HudRow({ label, value, tone = 'text-white' }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-[3px]">
      <span className="text-white/45 shrink-0">{label}</span>
      <span className={`font-medium tabular-nums text-right truncate ${tone}`}>{value}</span>
    </div>
  )
}

/** A titled group of rows inside a panel. */
export function HudSection({ title, tone = 'text-cyan-300', children }: { title: string; tone?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] px-3 py-2">
      <div className={`text-[10px] font-semibold uppercase tracking-[0.18em] mb-1 ${tone}`}>{title}</div>
      {children}
    </div>
  )
}

/** Thin progress / meter bar. */
export function HudBar({ value, tone = 'from-cyan-400 to-emerald-400' }: { value: number; tone?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)))
  return (
    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
      <div className={`h-full rounded-full bg-gradient-to-r ${tone} transition-[width] duration-100`} style={{ width: `${pct}%` }} />
    </div>
  )
}

/** Small rounded status chip. */
export function HudChip({
  children,
  tone = 'default',
  className = '',
}: {
  children: React.ReactNode
  tone?: 'default' | 'good' | 'warn' | 'bad' | 'info'
  className?: string
}) {
  const tones = {
    default: 'border-white/15 bg-white/5 text-white/70',
    good: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300',
    warn: 'border-amber-400/35 bg-amber-400/10 text-amber-300',
    bad: 'border-rose-400/35 bg-rose-400/10 text-rose-300',
    info: 'border-cyan-400/35 bg-cyan-400/10 text-cyan-300',
  } as const
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-mono font-medium leading-none ${tones[tone]} ${className}`}>
      {children}
    </span>
  )
}
