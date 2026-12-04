import { BarChart3, IndianRupee, Receipt, ShoppingBag, TrendingUp } from 'lucide-react'
import type { Analytics } from '../../types/pos'

type Money = (amount: number) => string
const paymentColors = { Cash: 'bg-teal-500', UPI: 'bg-sky-500', Card: 'bg-violet-500', 'Room Folio': 'bg-amber-500' } as const

function Comparison({ value, prior, label }: { value: number; prior: number; label: string }) {
  if (prior === 0) return <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">No prior data</span>
  const delta = Math.round((value - prior) / Math.abs(prior) * 100)
  const tone = delta < 0 ? 'bg-rose-50 text-rose-800' : delta > 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'
  return <span className={`rounded-full px-2 py-1 text-xs font-semibold ${tone}`}>{delta > 0 ? '+' : ''}{delta}% vs {label}</span>
}

function HourlySales({ buckets, money }: { buckets: Analytics['hourly']; money: Money }) {
  const maximum = Math.max(0, ...buckets.map(row => row.amount))
  const minimum = Math.min(0, ...buckets.map(row => row.amount))
  const range = maximum - minimum
  const baseline = 180 * (maximum / (range || 1)) + 12
  return <section className="panel min-w-0 p-5">
    <h2>Hourly Sales Trend</h2>
    {!range ? <div className="grid min-h-52 place-content-center justify-items-center gap-2 text-sm text-slate-500">
      <BarChart3 size={28} aria-hidden/> No sales in this period
    </div> : <svg viewBox="0 0 520 222" role="group" aria-label="Hourly net sales" className="mt-4 w-full">
      <line x1="8" x2="512" y1={baseline} y2={baseline} className="stroke-slate-300 dark:stroke-slate-600"/>
      {buckets.map((row, index) => {
        const x = 8 + index * 21
        const height = Math.abs(row.amount) * 180 / range
        const detail = `${row.label} · ${money(row.amount)} · ${row.count} ${row.count === 1 ? 'order' : 'orders'}`
        return <g key={row.label} tabIndex={0} aria-label={detail} className="group">
          <title>{detail}</title>
          <rect x={x} y="12" width="21" height="182" fill="transparent"/>
          <rect x={x + 2} y={row.amount < 0 ? baseline : baseline - height} width="17" height={Math.max(1, height)} rx="3"
            className={row.amount < 0 ? 'fill-rose-500' : 'fill-teal-600 dark:fill-teal-400'}/>
          {index % 4 === 0 || index === 23 ? <text x={x + 10} y="213" textAnchor="middle" className="fill-slate-600 text-[10px] dark:fill-slate-300">{row.label}</text> : null}
        </g>
      })}
    </svg>}
  </section>
}

export default function ReportDashboard({ report, prior, comparison, money, showTrending, setShowTrending }: {
  report: Analytics; prior: Analytics; comparison: string; money: Money
  showTrending: boolean; setShowTrending: (value: boolean) => void
}) {
  const busiest = report.usedTables[0]?.count ?? 1
  const cards = [
    { label: 'Net Sales', value: report.sales, prior: prior.sales, Icon: IndianRupee, tint: 'bg-teal-50 text-teal-800' },
    { label: 'Total Orders', value: report.count, prior: prior.count, Icon: ShoppingBag, tint: 'bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
    { label: 'Avg Order Value', value: report.average, prior: prior.average, Icon: TrendingUp, tint: 'bg-violet-50 text-violet-800 dark:bg-violet-950 dark:text-violet-300' },
    { label: 'GST Collected', value: report.tax, prior: prior.tax, Icon: Receipt, tint: 'bg-amber-50 text-amber-800' },
  ]
  const modes = Object.keys(paymentColors) as (keyof typeof paymentColors)[]
  const paymentTotal = modes.reduce((sum, mode) => sum + Math.max(0, report.payments[mode]), 0)
  const share = (amount: number, total: number) => total > 0 ? Math.max(0, amount) / total * 100 : 0
  const itemsTotal = report.items.reduce((sum, row) => sum + Math.max(0, row.amount), 0)
  return <>
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{cards.map(({ label, value, prior, Icon, tint }) => <section className="panel min-w-0 space-y-2 p-4" key={label}>
      <div className="flex items-center gap-2"><span className={`rounded-lg p-2 ${tint}`}><Icon size={17}/></span><h2 className="text-sm">{label}</h2></div>
      <p className="break-words text-2xl font-bold tracking-tight tabular-nums">{label === 'Total Orders' ? value.toLocaleString('en-IN') : money(value)}</p>
      <div><Comparison value={value} prior={prior} label={comparison}/></div>
      {label === 'Total Orders' && <div className="flex flex-wrap gap-1 text-[11px]">
        {[['Dine-In', report.orders.dinein], ['Takeaway', report.orders.parcel], ['Rooms', report.orders.room]].map(([channel, count]) =>
          <span key={channel} className="rounded-full border bg-slate-50 px-2 py-0.5">{channel} <strong>{count}</strong></span>)}
      </div>}
    </section>)}</div>
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <HourlySales buckets={report.hourly} money={money}/>
      <section className="panel p-5">
        <h2>Payment Mode Split</h2>
        <div aria-hidden className="my-4 flex h-3 overflow-hidden rounded-full bg-slate-100">
          {modes.map(mode => <span key={mode} className={paymentColors[mode]} style={{ width: `${share(report.payments[mode], paymentTotal)}%` }}/>)}
        </div>
        <dl className="divide-y">{modes.map(mode => <div key={mode} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 py-2 text-sm">
          <dt className="flex items-center gap-2"><span className={`size-2 rounded-full ${paymentColors[mode]}`}/>{mode}</dt>
          <dd className="caption">{report.payments[mode] < 0 ? '—' : share(report.payments[mode], paymentTotal).toFixed(1) + '%'}</dd><dd className="text-right font-semibold">{money(report.payments[mode])}</dd>
        </div>)}</dl>
        {modes.some(mode => report.payments[mode] < 0) && <p className="caption mt-2">Shares use positive net payments.</p>}
      </section>
    </div>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className="panel p-5" aria-label={showTrending ? 'Trending Items' : 'Top Selling Items'}>
        <div role="group" aria-label="Item ranking" className="inline-flex flex-wrap gap-1 rounded-lg border bg-slate-100 p-1">
          <button type="button" aria-pressed={!showTrending} onClick={() => setShowTrending(false)}
            className={`rounded-md px-2.5 py-1.5 text-sm font-semibold ${!showTrending ? 'bg-white text-teal-800' : 'text-slate-600'}`}>Top Selling Items</button>
          <button type="button" aria-pressed={showTrending} onClick={() => setShowTrending(true)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-semibold ${showTrending ? 'bg-white text-teal-800' : 'text-slate-600'}`}>
            <TrendingUp size={15}/> Trending Items
          </button>
        </div>
        {showTrending ? report.trendingItems.length ? <ol className="mt-2 divide-y">{report.trendingItems.map(row =>
          <li key={row.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <div><strong>{row.name}</strong><p className="caption">{row.qty} sold · {row.priorQty} prior</p></div>
            <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800">
              {row.growth === null ? 'New' : `+${row.growth.toLocaleString('en-IN', { maximumFractionDigits: 1 })}%`}
            </span>
          </li>)}</ol> : <p className="caption mt-3">No items gained sales this period.</p>
        : report.items.length ? <ol className="mt-2 divide-y">{report.items.map((row, index) => <li key={row.name} className="grid grid-cols-[auto_minmax(0,1fr)_minmax(5rem,1fr)_auto] items-center gap-3 py-2 text-sm">
          <span className="rounded-md bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-800">#{index + 1}</span>
          <div className="min-w-0"><strong className="break-words">{row.name}</strong><p className="caption">{row.qty} sold</p></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100" title={`${share(row.amount, itemsTotal).toFixed(1)}% of top-item revenue`}>
            <div className="h-full rounded-full bg-teal-500" style={{ width: `${share(row.amount, itemsTotal)}%` }}/>
          </div>
          <strong className="text-right">{money(row.amount)}</strong>
        </li>)}</ol> : <p className="caption mt-3">No items sold in this period.</p>}
      </section>
      <section className="panel p-5">
        <h2>Most Used Tables</h2>
        <p className="caption mt-1">Completed dine-in orders</p>
        {report.usedTables.length ? <ol className="mt-2 divide-y">{report.usedTables.map(row =>
          <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 text-sm">
            <div className="flex flex-wrap items-center gap-1.5">
              <strong>{row.label}</strong><span className="rounded-full border bg-slate-50 px-2 py-0.5 text-xs">{row.zone}</span>
            </div>
            <strong className="text-right">{money(row.revenue)}</strong>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
              <div className="h-full rounded-full bg-teal-500" style={{ width: `${row.count / busiest * 100}%` }}/>
            </div>
            <span className="caption text-right">{row.count} {row.count === 1 ? 'order' : 'orders'} served</span>
          </li>)}</ol> : <p className="caption mt-3">No completed dine-in table orders in this period.</p>}
      </section>
    </div>
  </>
}
