import { useState } from 'react'
import Reminders from './Reminders'
import { crops, MONTHS } from '../data/crops'

export default function Calendar() {
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const toSow = crops.filter(c => c.sow.includes(month))
  const toHarvest = crops.filter(c => c.harvest.includes(month))

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <h1 className="text-4xl">Crop Calendar</h1>
      <label className="flex items-center gap-3 font-semibold">
        Month
        <select value={month} onChange={e => setMonth(Number(e.target.value))}
          className="rounded-full border-2 border-walnut bg-white px-4 py-2 font-normal">
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <section className="rounded-3xl bg-moss p-6 text-oat">
          <h2 className="mb-2 text-2xl">Sow or plant in {MONTHS[month - 1]}</h2>
          <p>{toSow.length ? toSow.map(c => c.name).join(', ') : 'Nothing typical this month.'}</p>
        </section>
        <section className="rounded-3xl bg-walnut p-6 text-oat">
          <h2 className="mb-2 text-2xl">Harvest in {MONTHS[month - 1]}</h2>
          <p>{toHarvest.length ? toHarvest.map(c => c.name).join(', ') : 'Nothing typical this month.'}</p>
        </section>
      </div>

      <Reminders />

      <div className="overflow-x-auto rounded-3xl border-2 border-walnut">
        <table className="w-full min-w-[720px] text-center">
          <thead>
            <tr className="bg-walnut text-oat">
              <th className="p-2 text-left">Crop</th>
              {MONTHS.map(m => <th key={m} className="p-2">{m}</th>)}
            </tr>
          </thead>
          <tbody>
            {crops.map(c => (
              <tr key={c.id} className="border-t border-walnut/30">
                <td className="p-2 text-left font-semibold">{c.name}</td>
                {MONTHS.map((m, i) => {
                  const s = c.sow.includes(i + 1)
                  const h = c.harvest.includes(i + 1)
                  const cls = s && h ? 'bg-soil text-oat' : s ? 'bg-moss text-oat' : h ? 'bg-walnut text-oat' : ''
                  return <td key={m} className={`p-2 font-semibold ${cls}`}>{s && h ? 'S/H' : s ? 'S' : h ? 'H' : ''}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm">S = sow or plant, H = harvest. Approximate guide values.</p>
    </main>
  )
}