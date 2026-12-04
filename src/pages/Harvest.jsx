import { useState } from 'react'
import { crops, MONTHS, monthList, fmtDays } from '../data/crops'

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() + n)
  return d
}

const fmt = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Harvest() {
  const [cropId, setCropId] = useState(crops[0].id)
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'))

  const crop = crops.find(c => c.id === cropId)
  const earliest = date ? addDays(date, crop.days[0]) : null
  const latest = date ? addDays(date, crop.days[1]) : null
  const sowMonth = date ? Number(date.slice(5, 7)) : 0
  const offSeason = date && !crop.sow.includes(sowMonth)
  const daysAway = earliest ? Math.round((earliest - new Date()) / 86400000) : 0

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <h1 className="text-4xl">Harvest Predictor</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 font-semibold">
          Crop
          <select value={cropId} onChange={e => setCropId(e.target.value)}
            className="rounded-xl border-2 border-walnut bg-white px-4 py-2 font-normal">
            {crops.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Sowing or planting date
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="rounded-xl border-2 border-walnut bg-white px-4 py-2 font-normal" />
        </label>
      </div>

      {earliest && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-moss p-6 text-oat">
            <h2 className="mb-2 text-2xl">Estimated first harvest</h2>
            <p className="text-xl font-semibold">{fmt(earliest)} to {fmt(latest)}</p>
            <p>That is {fmtDays(crop.days)} after planting.</p>
            {daysAway > 0 && <p>The earliest date is about {daysAway} days from today.</p>}
          </div>
          {offSeason && (
            <div className="rounded-3xl bg-soil p-6 text-oat">
              <h2 className="mb-1 text-xl">Outside the usual season</h2>
              <p>{crop.name} is usually sown or planted in {monthList(crop.sow)}, not {MONTHS[sowMonth - 1]}. Timing and yield may differ.</p>
            </div>
          )}
        </div>
      )}
      <p className="text-sm">A simple estimate from typical maturity time. It does not use weather, variety or soil, so treat it as a guide.</p>
    </main>
  )
}