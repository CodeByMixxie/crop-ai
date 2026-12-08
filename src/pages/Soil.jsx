import { useState } from 'react'
import { API } from '../api'

const fields = [
  ['N', 'Nitrogen (N)'], ['P', 'Phosphorus (P)'], ['K', 'Potassium (K)'],
  ['temperature', 'Temperature (°C)'], ['humidity', 'Humidity (%)'],
  ['ph', 'Soil pH'], ['rainfall', 'Rainfall (mm)'],
]

export default function Soil() {
  const [form, setForm] = useState(Object.fromEntries(fields.map(([k]) => [k, ''])))
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    setResults(null)
    try {
      const body = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, Number(v)]))
      const res = await fetch(`${API}/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      setResults((await res.json()).results)
    } catch {
      setError('Could not reach the server. Is the backend running?')
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <h1 className="text-4xl">Soil Advisor</h1>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {fields.map(([key, label]) => (
          <label key={key} className="flex flex-col gap-1 font-semibold">
            {label}
            <input type="number" step="any" required value={form[key]}
              onChange={e => setForm({ ...form, [key]: e.target.value })}
              className="rounded-xl border-2 border-walnut bg-white px-4 py-2 font-normal" />
          </label>
        ))}
        <button className="cursor-pointer rounded-full bg-walnut px-6 py-3 font-semibold text-oat sm:col-span-2">
          Get recommendation
        </button>
      </form>
      {error && <p className="font-semibold">{error}</p>}
      {results && (
        <div className="space-y-3">
          {results.map((r, i) => (
            <div key={r.crop} className={`rounded-3xl p-5 text-oat ${i === 0 ? 'bg-moss' : 'bg-soil'}`}>
              <h2 className="text-2xl capitalize">{i === 0 ? 'Best match: ' : ''}{r.crop}</h2>
              <p>{r.confidence}% confidence</p>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}