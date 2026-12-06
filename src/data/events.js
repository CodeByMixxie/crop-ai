// Harvest reminders, saved in this browser only (localStorage).
const KEY = 'cropai-harvest-events'

export function loadEvents() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function save(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* storage blocked */ }
}

export function addEvent(ev) {
  const list = [...loadEvents(), { id: String(Date.now()), ...ev }]
  save(list)
  return list
}

export function removeEvent(id) {
  const list = loadEvents().filter(e => e.id !== id)
  save(list)
  return list
}

export function toDateStr(d) {
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00`)
  d.setDate(d.getDate() + n)
  return toDateStr(d)
}

export function daysUntil(dateStr) {
  const today = new Date(`${toDateStr(new Date())}T00:00:00`)
  return Math.round((new Date(`${dateStr}T00:00:00`) - today) / 86400000)
}

// Reminders that are due today or earlier: remindDays before the harvest date.
export function dueEvents(list) {
  return list.filter(e => daysUntil(e.date) <= e.remindDays && daysUntil(e.date) >= 0)
}

const esc = s => String(s).replace(/[\;,]/g, m => '\\' + m).replace(/\r?\n/g, '\\n')

// .ics file: opens in Google Calendar, Apple Calendar and Outlook, and rings
// on the phone even when the site is closed.
export function makeIcs(list) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Crop AI//Harvest//EN']
  for (const e of list) {
    const start = e.date.replaceAll('-', '')
    const end = addDays(e.date, 1).replaceAll('-', '')
    lines.push(
      'BEGIN:VEVENT', `UID:${e.id}@crop-ai`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${esc(`Harvest ${e.crop}`)}`, `DESCRIPTION:${esc(e.note || 'Harvest day')}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`Harvest ${e.crop}`)}`, 'TRIGGER:PT9H', 'END:VALARM',
    )
    if (e.remindDays > 0) {
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`${e.crop} harvest in ${e.remindDays} days`)}`,
        `TRIGGER:-P${e.remindDays - 1}DT15H`, 'END:VALARM')
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function downloadIcs(list) {
  const url = URL.createObjectURL(new Blob([makeIcs(list)], { type: 'text/calendar' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: 'harvest-reminders.ics' })
  a.click()
  URL.revokeObjectURL(url)
}
