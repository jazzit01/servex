import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { SUPPORT_EMAIL } from '../../constants/appInfo'
import { copyToClipboard } from '../../utils/copyToClipboard'

export default function CopySupportEmail() {
  const [status, setStatus] = useState<'copied' | 'error'>()
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    clearTimeout(timer.current)
    try {
      await copyToClipboard(SUPPORT_EMAIL)
      setStatus('copied')
      timer.current = setTimeout(() => setStatus(undefined), 2000)
    } catch {
      setStatus('error')
    }
  }

  return <span className="inline-flex flex-wrap items-center gap-1.5">
    <button type="button" aria-label="Copy support email" className="secondary gap-1 px-2 py-1 text-xs"
      onClick={() => void copy()}>
      {status === 'copied' ? <><Check size={13} className="text-emerald-700"/><span role="status">Copied!</span></>
        : <><Copy size={13}/> Copy</>}
    </button>
    {status === 'error' && <span role="alert" className="caption">Select and copy the email.</span>}
  </span>
}
