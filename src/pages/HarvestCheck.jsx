import { useState } from 'react'
import { Link } from 'react-router-dom'
import { API } from '../api'
import { addDays, addEvent, toDateStr } from '../data/events'

const LABELS = {
  ready: ['Ready to harvest', 'bg-moss'],
  almost: ['Almost ready', 'bg-walnut'],
  not_ready: ['Not ready yet', 'bg-soil'],
  unclear: ['Not sure from this photo', 'bg-soil'],
}

// Best harvest day: little rain chance and under 2 mm of rain.
async function bestDays(city) {
  const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`)
  const place = (await geo.json()).results?.[0]
  if (!place) throw new Error('place')
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&daily=precipitation_probability_max,precipitation_sum&timezone=auto`)
  const d = (await res.json()).daily
  return d.time.map((date, i) => ({ date, rain: d.precipitation_sum[i], chance: d.precipitation_probability_max[i] }))
}

export default function HarvestCheck() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [cropHint, setCropHint] = useState('')
  const [soil, setSoil] = useState('')
  const [city, setCity] = useState('')
  const [status, setStatus] = useState('')
  const [out, setOut] = useState(null)
  const [forecast, setForecast] = useState(null)
  const [saved, setSaved] = useState(false)

  function pick(e) {
    const f = e.target.files[0]
    setFile(f || null)
    setPreview(f ? URL.createObjectURL(f) : '')
    setOut(null); setSaved(false); setStatus('')
  }

  async function submit(e) {
    e.preventDefault()
    if (!file) return setStatus('Choose a photo first.')
    setStatus('Checking your crop...')
    setOut(null); setForecast(null); setSaved(false)
    const body = new FormData()
    body.append('file', file)
    body.append('crop_hint', cropHint)
    body.append('soil', soil)
    body.append('location', city)
    try {
      const res = await fetch(`${API}/harvest-check`, { method: 'POST', body })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || 'Something went wrong. Is the backend running?')
      }
      setOut(await res.json())
      setStatus('')
    } catch (err) {
      setStatus(err.message)
      return
    }
    if (city.trim()) {
      try { setForecast(await bestDays(city.trim())) } catch { setForecast([]) }
    }
  }

  const r = out?.result
  const lo = r?.daysToHarvestMin ?? 0
  const hi = r?.daysToHarvestMax ?? 0
  const good = (forecast || []).filter(d => d.chance <= 30 && d.rain < 2)
  const windowDays = good.filter(d => {
    const t = Math.round((new Date(`${d.date}T00:00:00`) - new Date(`${toDateStr(new Date())}T00:00:00`)) / 86400000)
    return t >= lo
  })
  const suggested = windowDays[0]?.date || addDays(toDateStr(new Date()), hi || lo)

  function save() {
    addEvent({ crop: r.crop || 'Crop', date: suggested, remindDays: 1, note: `Photo check: ${LABELS[r.readiness][0]}. ${r.tips[0] || ''}` })
    setSaved(true)
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <h1 className="text-4xl">Harvest Check</h1>
      <p>Upload a photo of your crop. The AI looks for signs of ripeness and problems, and estimates the days left.</p>
      <form onSubmit={submit} className="space-y-4">
        <input type="file" accept="image/*" onChange={pick} aria-label="Crop photo"
          className="block w-full rounded-xl border-2 border-walnut bg-white p-3" />
        {preview && <img src={preview} alt="Your crop" className="max-h-72 rounded-3xl" />}
        <div className="grid gap-3 sm:grid-cols-3">
          <input value={cropHint} onChange={e => setCropHint(e.target.value)} placeholder="Crop (optional)" aria-label="Crop"
            className="rounded-xl border-2 border-walnut bg-white px-4 py-2" />
          <select value={soil} onChange={e => setSoil(e.target.value)} aria-label="Soil type"
            className="rounded-xl border-2 border-walnut bg-white px-4 py-2">
            <option value="">Soil type (optional)</option>
            {['Alluvial', 'Black', 'Red', 'Sandy', 'Clay', 'Loamy'].map(s => <option key={s}>{s}</option>)}
          </select>
          <input value={city} onChange={e => setCity(e.target.value)} placeholder="Your city, for weather" aria-label="City"
            className="rounded-xl border-2 border-walnut bg-white px-4 py-2" />
        </div>
        <button className="cursor-pointer rounded-full bg-walnut px-6 py-3 font-semibold text-oat">Check my crop</button>
      </form>
      <p role="status">{status}</p>

      {out && (
        <div className="space-y-4">
          {out.demo && <p className="rounded-xl border-2 border-walnut bg-white p-3">Demo result. Add ANTHROPIC_API_KEY in backend/.env to analyse real photos.</p>}
          {!r.identified ? (
            <p className="rounded-3xl bg-soil p-5 text-oat">This doesn't look like a crop plant. Try a clearer, closer photo.</p>
          ) : (
            <>
              <section className={`rounded-3xl p-6 text-oat ${LABELS[r.readiness][1]}`}>
                <h2 className="text-3xl">{LABELS[r.readiness][0]}</h2>
                <p>{r.crop}{r.growthStage && `, ${r.growthStage}`} · confidence: {r.confidence}</p>
                {r.readiness !== 'ready' && r.readiness !== 'unclear' && (
                  <p className="mt-2 text-xl font-semibold">About {lo === hi ? lo : `${lo} to ${hi}`} days to harvest</p>
                )}
              </section>
              {r.signs.length > 0 && <section className="rounded-3xl bg-white p-5"><h2 className="text-2xl">What the AI saw</h2><ul className="list-disc pl-5">{r.signs.map(s => <li key={s}>{s}</li>)}</ul></section>}
              {r.problems.length > 0 && <section className="rounded-3xl bg-white p-5"><h2 className="text-2xl">Problems spotted</h2><ul className="list-disc pl-5">{r.problems.map(p => <li key={p.name}>{p.name} ({p.severity})</li>)}</ul></section>}
              {r.pesticides.length > 0 && (
                <section className="rounded-3xl bg-walnut p-5 text-oat">
                  <h2 className="text-2xl">Treatment options</h2>
                  <ul className="list-disc space-y-1 pl-5">{r.pesticides.map(p => <li key={p.name}><strong>{p.name}</strong>{p.forProblem && ` for ${p.forProblem}`}. {p.note}</li>)}</ul>
                  <p className="mt-2 text-sm">AI suggestions. Check with your local agriculture office and follow the product label before spraying.</p>
                </section>
              )}
              {r.tips.length > 0 && <section className="rounded-3xl bg-white p-5"><h2 className="text-2xl">Tips</h2><ul className="list-disc pl-5">{r.tips.map(t => <li key={t}>{t}</li>)}</ul></section>}
              {forecast && (
                <section className="rounded-3xl bg-moss p-5 text-oat">
                  <h2 className="text-2xl">Best harvest days</h2>
                  {forecast.length === 0 ? <p>Couldn't find that city's forecast.</p>
                    : windowDays.length ? <p>{windowDays.slice(0, 4).map(d => d.date).join(', ')} (little or no rain)</p>
                    : <p>No dry day in the next week after your crop is ready. Check again in a few days.</p>}
                </section>
              )}
              {r.readiness !== 'unclear' && (
                <div className="flex flex-wrap items-center gap-3">
                  <button onClick={save} disabled={saved} className="cursor-pointer rounded-full bg-walnut px-6 py-3 font-semibold text-oat disabled:opacity-60">
                    {saved ? 'Added' : `Add ${suggested} to my reminders`}
                  </button>
                  {saved && <Link to="/calendar" className="font-semibold text-moss underline">Open reminders</Link>}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </main>
  )
}
