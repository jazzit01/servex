import { useState, useRef, type PointerEvent } from 'react'
import { BedDouble, MoveDiagonal2 } from 'lucide-react'
import { editRect, GRID } from '../../types/floorLayout'
import type { zoneAppearance } from './zoneAppearance'
import type { FloorTable, LayoutRect, Order } from '../../types/pos'

export const statusVisuals = {
  vacant: { title: 'Vacant', dot: 'bg-green-500', edge: 'border-slate-300' },
  occupied: { title: 'Occupied', dot: 'bg-amber-500', edge: 'border-amber-500' },
  billed: { title: 'Bill Printed', dot: 'bg-emerald-700', edge: 'border-emerald-500' },
  cleaning: { title: 'Cleaning', dot: 'bg-rose-400', edge: 'border-rose-400' },
} as const

const silhouettes = {
  bistro: 'inset-y-1 inset-x-2 rounded-full',
  dining: 'inset-1.5 rounded-2xl',
  banquet: 'inset-y-2 inset-x-0.5 rounded-xl',
  suite: 'inset-0.5 rounded-lg',
} as const

function ChairMarks({ shape }: { shape: keyof typeof silhouettes }) {
  const chair = 'shrink-0 border border-current bg-white/80 dark:bg-slate-900'
  if (shape === 'suite') return null
  return <span aria-hidden className="pointer-events-none absolute inset-0 text-slate-300 dark:text-slate-500">
    {(shape === 'bistro' || shape === 'dining') && <>
      <span className={`absolute left-0 top-1/2 h-8 w-3 -translate-y-1/2 rounded-l-full ${chair}`}/>
      <span className={`absolute right-0 top-1/2 h-8 w-3 -translate-y-1/2 rounded-r-full ${chair}`}/>
    </>}
    {shape !== 'bistro' && (['top-0', 'bottom-0'] as const).map(edge =>
      <span key={edge} className={`absolute inset-x-[16%] flex justify-evenly ${edge}`}>
        {(shape === 'dining' ? [0] : [0, 1, 2]).map(index => <span key={index} className={`h-3 w-5 rounded-md ${chair}`}/>)}
      </span>)}
  </span>
}

interface Gesture {
  pointer: number; x: number; y: number; resize: boolean
  base: LayoutRect; next: LayoutRect | null; scroll: HTMLElement | null
  left: number; top: number
}

export default function LocationCard({ location, appearance, code, order, now, currency, editing, disabled, onClick, onLayout }: {
  location: FloorTable; code: string; appearance: ReturnType<typeof zoneAppearance>; order?: Order; now: number; currency: string; editing: boolean; disabled: boolean
  onClick: () => void; onLayout: (rect: LayoutRect) => void
}) {
  const [preview, setPreview] = useState<LayoutRect | null>(null)
  const gesture = useRef<Gesture | null>(null)
  const rect = preview ?? location
  const status = statusVisuals[location.status]
  const shape = location.type === 'room' || appearance.type === 'room' ? 'suite' :
    location.capacity <= 2 ? 'bistro' : location.capacity <= 4 ? 'dining' : 'banquet'
  const live = order && (location.status === 'occupied' || location.status === 'billed')
  const date = order && Date.parse(order.created_at.replace(' ', 'T') + (order.created_at.includes('Z') ? '' : 'Z'))
  const minutes = date && Number.isFinite(date) ? Math.max(0, Math.floor((now - date) / 60000)) : 0
  const timer = minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`
  const total = live && currency + order.grand_total.toLocaleString(undefined, { maximumFractionDigits: 2 })

  function begin(event: PointerEvent<HTMLElement>) {
    if (!editing || disabled || event.button !== 0 || gesture.current) return
    const scroll = event.currentTarget.closest<HTMLElement>('[data-floor-scroll]')
    gesture.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, base: location, next: null,
      resize: Boolean((event.target as HTMLElement).closest('[data-resize]')), scroll, left: scroll?.scrollLeft ?? 0, top: scroll?.scrollTop ?? 0 }
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }

  function move(event: PointerEvent<HTMLElement>) {
    const state = gesture.current
    if (!state || state.pointer !== event.pointerId) return
    const bounds = state.scroll?.getBoundingClientRect()
    if (bounds && state.scroll) {
      const horizontal = event.clientX > bounds.right - 24 ? GRID : event.clientX < bounds.left + 24 ? -GRID : 0
      const vertical = event.clientY > bounds.bottom - 24 ? GRID : event.clientY < bounds.top + 24 ? -GRID : 0
      if (horizontal || vertical) state.scroll.scrollBy(horizontal, vertical)
    }
    const dx = event.clientX - state.x + (state.scroll?.scrollLeft ?? 0) - state.left
    const dy = event.clientY - state.y + (state.scroll?.scrollTop ?? 0) - state.top
    if (!state.next && Math.abs(dx) < 3 && Math.abs(dy) < 3) return
    state.next = editRect(state.base, dx, dy, state.resize)
    setPreview(state.next)
  }

  function finish(pointer: number, save: boolean) {
    if (gesture.current?.pointer !== pointer) return
    if (save && gesture.current.next) onLayout(gesture.current.next)
    gesture.current = null
    setPreview(null)
  }

  return <button type="button" disabled={disabled} title={code === location.label ? code : `${code} · ${location.label}`}
    aria-label={`${code}, ${status.title}, ${location.capacity} seats${live ? `, ${total}, ${timer}` : ''}${editing ? '. Use arrows to move or Shift and arrows to resize' : ''}`}
    className={`group absolute isolate grid place-items-center rounded-lg text-slate-800 tabular-nums ${editing ? 'touch-none select-none cursor-grab active:cursor-grabbing' : 'transition hover:-translate-y-px'} ${preview ? 'z-10 ring-2 ring-teal-500' : ''}`}
    style={{ left: rect.x_pos, top: rect.y_pos, width: rect.width, height: rect.height }}
    onPointerDown={begin} onPointerMove={move} onPointerUp={event => finish(event.pointerId, true)}
    onPointerCancel={event => finish(event.pointerId, false)} onLostPointerCapture={event => finish(event.pointerId, false)}
    onClick={() => { if (!editing) onClick() }}
    onKeyDown={event => {
      if (!editing || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      const x = event.key === 'ArrowLeft' ? -GRID : event.key === 'ArrowRight' ? GRID : 0
      const y = event.key === 'ArrowUp' ? -GRID : event.key === 'ArrowDown' ? GRID : 0
      onLayout(editRect(location, x, y, event.shiftKey))
    }}>
    <ChairMarks shape={shape}/>
    <span aria-hidden className={`pointer-events-none absolute border-2 bg-white shadow-sm group-hover:shadow-md dark:bg-slate-900 ${silhouettes[shape]} ${status.edge}`}>
      {shape === 'suite' && <span className={`absolute inset-y-1 left-0.5 w-1 rounded-full ${appearance.accent}`}/>}
    </span>
    <span className={`relative z-[1] flex h-full w-full flex-col items-center justify-between py-3 ${shape === 'bistro' ? 'px-6' : 'px-4'}`}>
      <span className="flex max-w-full items-center gap-1.5">
        {shape === 'suite' && <BedDouble size={15} className="shrink-0" aria-hidden/>}
        <strong className="min-w-0 truncate text-sm leading-tight">{code}</strong>
        <span aria-hidden className={`size-2 shrink-0 rounded-full ${status.dot}`}/>
      </span>
      {live && <strong className="max-w-full truncate text-lg leading-none" title={total || undefined}>{total}</strong>}
      <span className={`rounded px-1.5 text-[11px] font-semibold leading-4 ${appearance.badge}`}>{live ? timer : `${location.capacity}p`}</span>
    </span>
    {editing && <span data-resize title="Drag to resize" className="absolute bottom-0 right-0 z-[2] grid size-5 cursor-nwse-resize place-items-center rounded-tl-md bg-teal-700 text-white"><MoveDiagonal2 size={13} /></span>}
  </button>
}
