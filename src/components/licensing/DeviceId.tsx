import { useEffect, useId, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { copyToClipboard } from '../../utils/copyToClipboard'

export default function DeviceId({ value }: { value: string }) {
  const id = useId()
  const [feedback, setFeedback] = useState<'copied' | 'error'>()
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    clearTimeout(timer.current)
    try {
      await copyToClipboard(value)
      clearTimeout(timer.current)
      setFeedback('copied')
      timer.current = setTimeout(() => setFeedback(undefined), 2000)
    } catch {
      setFeedback('error')
    }
  }

  return <div className="space-y-1.5">
    <label htmlFor={id} className="block text-sm font-medium text-slate-700">Device ID</label>
    <div className="flex min-w-0 items-center gap-1.5 rounded-lg border bg-slate-50 p-1.5">
      <input id={id} readOnly value={value} onFocus={event => event.currentTarget.select()}
        className="min-w-0 flex-1 select-all rounded bg-transparent px-2 py-1 font-mono text-sm font-semibold tabular-nums"/>
      <button className={`secondary shrink-0 gap-1.5 px-2 py-1 text-xs ${feedback === 'copied' ? 'text-emerald-700' : ''}`}
        type="button" aria-label="Copy Device ID" onClick={() => void copy()}>
        {feedback === 'copied' ? <><Check size={14}/><span role="status">Copied!</span></> : <><Copy size={14}/> Copy</>}
      </button>
    </div>
    {feedback === 'error' && <p role="alert" className="caption">Select and copy the Device ID manually.</p>}
  </div>
}
