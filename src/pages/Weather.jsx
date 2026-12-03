import { useState } from 'react'

function getAlerts(d) {
  return d.time.flatMap((date, i) => {
    const list = []
    if (d.temperature_2m_max[i] >= 40) list.push(`${date}: Extreme heat`)
    if (d.temperature_2m_min[i] <= 4) list.push(`${date}: Frost risk`)
    if (d.precipitation_sum[i] >= 50) list.push(`${date}: Heavy rain`)
    return list
  })
}

function getAdvice(d) {
  const rain = d.precipitation_sum[0] + d.precipitation_sum[1]
  if (rain >= 5) return 'Rain expected today or tomorrow. You can likely skip watering.'
  if (d.temperature_2m_max[0] >= 35) return 'Hot and mostly dry. Water early morning or evening.'
  return 'Little rain expected. Check soil moisture and water if dry.'
}

export default function Weather() {
  const [city, setCity] = useState('')
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('')

  async function search(e) {
    e.preventDefault()
    if (!city.trim()) return
    setStatus('Loading...')
    setData(null)
    try {
      const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=1`)
      const place = (await geo.json()).results?.[0]
      if (!place) return setStatus('City not found.')

      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`)
      if (!res.ok) throw new Error()
      const { daily } = await res.json()
      setData({ place, daily })
      setStatus('')
    } catch {
      setStatus('Could not load weather. Try again.')
    }
  }

  const alerts = data ? getAlerts(data.daily) : []

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <h1 className="text-4xl">Weather</h1>
      <form onSubmit={search} className="flex gap-3">
        <input value={city} onChange={e => setCity(e.target.value)} placeholder="Enter a city"
          aria-label="City" className="flex-1 rounded-full border-2 border-walnut bg-white px-5 py-3" />
        <button className="cursor-pointer rounded-full bg-walnut px-6 font-semibold text-oat">Search</button>
      </form>
      <p>{status}</p>

      {data && (
        <>
          <h2 className="text-2xl">{data.place.name}, {data.place.country}</h2>
          <div className="rounded-3xl bg-walnut p-6 text-oat">
            <h2 className="text-2xl">Alerts</h2>
            {alerts.length ? alerts.map(a => <p key={a}>{a}</p>) : <p>No alerts this week.</p>}
          </div>
          <div className="rounded-3xl bg-moss p-6 text-oat">
            <h2 className="text-2xl">Irrigation advice</h2>
            <p>{getAdvice(data.daily)}</p>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {data.daily.time.map((date, i) => (
              <div key={date} className="rounded-3xl bg-soil p-5 text-oat">
                <p className="font-semibold">{date}</p>
                <p>High {data.daily.temperature_2m_max[i]}°C</p>
                <p>Low {data.daily.temperature_2m_min[i]}°C</p>
                <p>Rain {data.daily.precipitation_sum[i]} mm</p>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  )
}