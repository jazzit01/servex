import { PUBLISHER_NAME, SUPPORT_EMAIL } from '../../constants/appInfo'
import CopySupportEmail from '../ui/CopySupportEmail'
import { useState } from 'react'
import { CheckCircle2, KeyRound } from 'lucide-react'
import DeviceId from './DeviceId'
import { Field, Modal } from '../ManagementControls'
import type { LicenseState } from '../../types/pos'

export default function LicenseModal({ state, close, activated }: {
  state: LicenseState; close: () => void; activated: (state: LicenseState) => void
}) {
  const [key, setKey] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const active = state.mode === 'active'
  return <Modal compact title="Activate ServeX" onClose={close} dismissLabel="Close" dismissDisabled={busy}>
    <form noValidate className="space-y-3" onSubmit={async event => {
      event.preventDefault()
      if (busy || (active && !updating)) return
      if (!key.trim()) { setError('Enter an Activation Key.'); return }
      setBusy(true)
      setError('')
      try {
        activated(await window.servexApi.activateLicense(key))
        setKey('')
        setConfirmed(true)
        setUpdating(false)
      } catch (cause) { setError((cause as Error).message.replace(/^Error invoking remote method '[^']+': Error: /, '')) }
      finally { setBusy(false) }
    }}>
      {active ? <div className="rounded-lg border bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 size={17}/> Active Commercial License</p>
        {confirmed && <p role="status" className="mt-1">ServeX activated offline.</p>}
      </div> : <p className="text-sm text-slate-600">{state.mode === 'expired'
        ? 'Trial expired.' : `Trial · ${state.daysLeft} day${state.daysLeft === 1 ? '' : 's'} left`}</p>}
      <DeviceId value={state.machine}/>
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <p>Send your Device ID to <span className="select-all font-medium">{SUPPORT_EMAIL}</span> to receive your Activation Key.</p>
        <CopySupportEmail/>
      </div>
      {active && <button type="button" className="text-sm font-medium text-teal-800 hover:underline"
        aria-expanded={updating} disabled={busy} onClick={() => { setUpdating(!updating); setKey(''); setError('') }}>
        {updating ? 'Cancel key update' : 'Update / Transfer Key'}
      </button>}
      {(!active || updating) && <div className="space-y-3">
        <Field label="Activation Key"><input data-modal-focus autoFocus={updating} className="field font-mono text-sm"
          maxLength={256} aria-invalid={Boolean(error)} aria-describedby={error ? 'activation-error' : undefined}
          spellCheck={false} autoComplete="off" disabled={busy} value={key}
          onChange={event => { setKey(event.target.value); setError('') }} placeholder="SVX-XXXX-XXXX-XXXX"/></Field>
        {error && <p id="activation-error" role="alert" className="text-sm text-rose-800">{error}</p>}
        <button className="primary" disabled={busy}><KeyRound size={16}/> Activate Offline</button>
      </div>}
    </form>
    <p className="mt-4 border-t pt-2 text-xs text-slate-500">Licensed by {PUBLISHER_NAME}</p>
  </Modal>
}
