import { useState } from 'react'

const production = [
  ['area', 'Area (acres)'],
  ['yield', 'Expected yield (quintals per acre)'],
  ['price', 'Selling price (₹ per quintal)'],
]
const costs = [
  ['seeds', 'Seeds (₹)'],
  ['fertilizer', 'Fertilizer and pesticide (₹)'],
  ['labour', 'Labour (₹)'],
  ['irrigation', 'Irrigation and fuel (₹)'],
  ['other', 'Other costs (₹)'],
]

const money = x => `${x < 0 ? '-' : ''}₹${Math.abs(Math.round(x)).toLocaleString('en-IN')}`

function Field({ name, label, value, onChange }) {
  return (
    <label className="flex flex-col gap-1 font-semibold">
      {label}
      <input type="number" min="0" step="any" value={value} onChange={e => onChange(name, e.target.value)}
        className="rounded-xl border-2 border-walnut bg-white px-4 py-2 font-normal" />
    </label>
  )
}

export default function Profit() {
  const [v, setV] = useState({})
  const set = (k, val) => setV({ ...v, [k]: val })
  const n = k => Number(v[k]) || 0

  const quintals = n('area') * n('yield')
  const revenue = quintals * n('price')
  const cost = costs.reduce((sum, [k]) => sum + n(k), 0)
  const profit = revenue - cost
  const perAcre = n('area') > 0 ? profit / n('area') : 0
  const breakEven = quintals > 0 ? cost / quintals : 0

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <h1 className="text-4xl">Profit Calculator</h1>
      <section className="space-y-3">
        <h2 className="text-2xl">Production</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {production.map(([k, l]) => <Field key={k} name={k} label={l} value={v[k] ?? ''} onChange={set} />)}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl">Costs for the whole area</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {costs.map(([k, l]) => <Field key={k} name={k} label={l} value={v[k] ?? ''} onChange={set} />)}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl bg-moss p-5 text-oat"><p>Total harvest</p><p className="text-2xl font-semibold">{quintals.toLocaleString('en-IN')} quintals</p></div>
        <div className="rounded-3xl bg-moss p-5 text-oat"><p>Expected income</p><p className="text-2xl font-semibold">{money(revenue)}</p></div>
        <div className="rounded-3xl bg-soil p-5 text-oat"><p>Total cost</p><p className="text-2xl font-semibold">{money(cost)}</p></div>
        <div className="rounded-3xl bg-walnut p-5 text-oat">
          <p>{profit < 0 ? 'Loss' : 'Profit'}</p>
          <p className="text-2xl font-semibold">{money(profit)}</p>
          <p>{money(perAcre)} per acre</p>
        </div>
        <div className="rounded-3xl bg-walnut p-5 text-oat sm:col-span-2">
          <p>Break-even price</p>
          <p className="text-2xl font-semibold">{money(breakEven)} per quintal</p>
          <p>Selling below this price means a loss.</p>
        </div>
      </section>
      <p className="text-sm">These results come only from the numbers you enter. Use your own local prices and costs.</p>
    </main>
  )
}