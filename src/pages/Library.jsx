import { useState } from 'react'
import { crops, monthList, fmtDays } from '../data/crops'

const types = ['All', 'Kharif', 'Rabi', 'Zaid', 'Perennial']

export default function Library() {
  const [type, setType] = useState('All')
  const [q, setQ] = useState('')
  const list = crops.filter(
    c => (type === 'All' || c.type === type) && c.name.toLowerCase().includes(q.toLowerCase())
  )

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <h1 className="text-4xl">Crop Library</h1>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search crops" aria-label="Search crops"
        className="w-full rounded-full border-2 border-walnut bg-white px-5 py-3" />
      <div className="flex flex-wrap gap-3">
        {types.map(t => (
          <button key={t} onClick={() => setType(t)}
            className={`cursor-pointer rounded-full border-2 border-walnut px-5 py-2 font-semibold ${type === t ? 'bg-walnut text-oat' : 'text-walnut'}`}>
            {t}
          </button>
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(c => (
          <article key={c.id} className="space-y-1 rounded-3xl bg-moss p-6 text-oat">
            <h2 className="text-2xl">{c.name}</h2>
            <p className="text-sm font-semibold uppercase tracking-wide">{c.type}</p>
            <p>Sow/plant: {monthList(c.sow)}</p>
            <p>Harvest: {monthList(c.harvest)}</p>
            <p>First harvest after: {fmtDays(c.days)}</p>
            <p>Water: {c.water}</p>
            <p>Temperature: {c.temp}</p>
            <p>Soil: {c.soil}</p>
          </article>
        ))}
      </div>
      {!list.length && <p>No crops found.</p>}
      <p className="text-sm">Approximate guide values. They vary by region and variety, so confirm with your local agriculture office.</p>
    </main>
  )
}