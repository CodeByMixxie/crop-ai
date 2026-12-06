import { useEffect, useState } from 'react'
import { addEvent, daysUntil, downloadIcs, dueEvents, loadEvents, removeEvent, toDateStr } from '../data/events'

export default function Reminders() {
  const [list, setList] = useState(loadEvents)
  const [crop, setCrop] = useState('')
  const [date, setDate] = useState(toDateStr(new Date()))
  const [remind, setRemind] = useState(1)
  const due = dueEvents(list)

  // Browser notification for reminders due today (works while the site is open).
  useEffect(() => {
    if (!due.length || typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const seen = JSON.parse(sessionStorage.getItem('cropai-notified') || '[]')
    due.filter(e => !seen.includes(e.id)).forEach(e => new Notification(`Harvest ${e.crop}`, { body: `${e.date}: ${e.note || 'Harvest day'}` }))
    sessionStorage.setItem('cropai-notified', JSON.stringify(due.map(e => e.id)))
  }, [list]) // eslint-disable-line

  function add(e) {
    e.preventDefault()
    if (!crop.trim()) return
    setList(addEvent({ crop: crop.trim(), date, remindDays: Number(remind), note: '' }))
    setCrop('')
  }

  const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date))
  return (
    <section className="space-y-4 rounded-3xl bg-white p-6">
      <h2 className="text-2xl">My harvest reminders</h2>
      {due.length > 0 && (
        <p role="alert" className="rounded-xl bg-soil p-3 text-oat">
          Due soon: {due.map(e => `${e.crop} (${daysUntil(e.date) === 0 ? 'today' : `in ${daysUntil(e.date)} days`})`).join(', ')}
        </p>
      )}
      <form onSubmit={add} className="flex flex-wrap items-end gap-3">
        <input value={crop} onChange={e => setCrop(e.target.value)} placeholder="Crop" aria-label="Crop" className="rounded-xl border-2 border-walnut px-4 py-2" />
        <label className="text-sm font-semibold">Harvest date
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="ml-2 rounded-xl border-2 border-walnut px-3 py-2 font-normal" />
        </label>
        <label className="text-sm font-semibold">Remind me
          <select value={remind} onChange={e => setRemind(e.target.value)} className="ml-2 rounded-xl border-2 border-walnut px-3 py-2 font-normal">
            <option value={0}>On the day</option><option value={1}>1 day before</option><option value={3}>3 days before</option><option value={7}>7 days before</option>
          </select>
        </label>
        <button className="cursor-pointer rounded-full bg-walnut px-5 py-2 font-semibold text-oat">Add reminder</button>
      </form>
      {sorted.length === 0 ? <p>No reminders yet. Add one above, or use Harvest Check on a photo.</p> : (
        <ul className="space-y-2">
          {sorted.map(e => (
            <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-walnut/30 p-3">
              <span className="font-semibold">{e.crop}</span>
              <span>{e.date} ({daysUntil(e.date) < 0 ? 'past' : daysUntil(e.date) === 0 ? 'today' : `in ${daysUntil(e.date)} days`})</span>
              <button onClick={() => setList(removeEvent(e.id))} className="ml-auto cursor-pointer font-semibold text-moss underline">Remove</button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-3">
        <button disabled={!sorted.length} onClick={() => downloadIcs(sorted)} className="cursor-pointer rounded-full border-2 border-walnut px-5 py-2 font-semibold disabled:opacity-50">Download for phone calendar (.ics)</button>
        {typeof Notification !== 'undefined' && Notification.permission === 'default' && (
          <button onClick={() => Notification.requestPermission().then(() => setList([...list]))} className="cursor-pointer rounded-full border-2 border-walnut px-5 py-2 font-semibold">Turn on browser alerts</button>
        )}
      </div>
      <p className="text-sm">Reminders are saved in this browser only. The .ics file keeps them on your phone.</p>
    </section>
  )
}
