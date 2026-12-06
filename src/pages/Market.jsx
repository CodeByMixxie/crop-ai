import { useEffect, useState } from 'react'
import { API } from '../api'

const STATES = ['Uttar Pradesh', 'Maharashtra', 'Madhya Pradesh', 'Punjab', 'Haryana', 'Rajasthan', 'Gujarat', 'Karnataka', 'Tamil Nadu', 'West Bengal', 'Bihar']

export default function Market() {
  const [state, setState] = useState('Uttar Pradesh')
  const [crop, setCrop] = useState('')
  const [rows, setRows] = useState(null)
  const [sample, setSample] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function load(e) {
    e?.preventDefault()
    setLoading(true); setError('')
    try {
      const q = new URLSearchParams({ state, commodity: crop.trim() })
      const res = await fetch(`${API}/prices?${q}`)
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || 'Something went wrong.')
      const data = await res.json()
      setRows(data.records); setSample(data.sample); setNote(data.note || '')
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Could not reach the backend. Is it running?' : err.message)
      setRows(null)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, []) // eslint-disable-line

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <h1 className="text-4xl">Market Prices</h1>
      <p>Mandi rates in ₹ per quintal, from government Agmarknet data.</p>
      <form onSubmit={load} className="flex flex-wrap gap-3">
        <select value={state} onChange={e => setState(e.target.value)} aria-label="State" className="rounded-full border-2 border-walnut bg-white px-4 py-2">
          {STATES.map(s => <option key={s}>{s}</option>)}
        </select>
        <input value={crop} onChange={e => setCrop(e.target.value)} placeholder="Crop, e.g. Tomato" aria-label="Crop" className="rounded-full border-2 border-walnut bg-white px-4 py-2" />
        <button className="cursor-pointer rounded-full bg-walnut px-6 py-2 font-semibold text-oat">Show prices</button>
      </form>
      {(sample || note) && (
        <p className="rounded-xl border-2 border-walnut bg-white p-3">
          {note || 'Sample data, not live. Add DATA_GOV_API_KEY in backend/.env for live prices.'}
        </p>
      )}
      {loading && <p role="status">Loading prices. The government server can take up to a minute the first time...</p>}
      {error && <p role="alert" className="rounded-xl bg-soil p-3 text-oat">{error}</p>}
      {rows && !loading && (rows.length === 0 ? <p>No prices found. Try another crop or state.</p> : (
        <div className="overflow-x-auto rounded-3xl border-2 border-walnut">
          <table className="w-full min-w-[640px] text-left">
            <thead><tr className="bg-walnut text-oat">{['Crop', 'Market', 'District', 'Min', 'Max', 'Modal', 'Date'].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-walnut/30">
                  <td className="p-3 font-semibold">{r.commodity}</td><td className="p-3">{r.market}</td><td className="p-3">{r.district}</td>
                  <td className="p-3">₹{r.min}</td><td className="p-3">₹{r.max}</td><td className="p-3 font-semibold">₹{r.modal}</td><td className="p-3">{r.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </main>
  )
}