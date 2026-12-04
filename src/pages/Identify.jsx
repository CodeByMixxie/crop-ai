import { useState } from 'react'
import { API } from '../api'

export default function Identify() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('')

  function pick(e) {
    const f = e.target.files[0]
    setFile(f || null)
    setPreview(f ? URL.createObjectURL(f) : '')
    setData(null)
    setStatus('')
  }

  async function submit(e) {
    e.preventDefault()
    if (!file) return setStatus('Choose a photo first.')
    setStatus('Analysing...')
    setData(null)
    const body = new FormData()
    body.append('file', file)
    try {
      const res = await fetch(`${API}/identify-disease`, { method: 'POST', body })
      if (!res.ok) throw new Error()
      setData(await res.json())
      setStatus('')
    } catch {
      setStatus('Something went wrong. Is the backend running?')
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <h1 className="text-4xl">Plant Disease Identifier</h1>
      <form onSubmit={submit} className="space-y-4">
        <input type="file" accept="image/*" onChange={pick} aria-label="Leaf photo"
          className="block w-full rounded-xl border-2 border-walnut bg-white p-3" />
        {preview && <img src={preview} alt="Your upload" className="max-h-72 rounded-3xl" />}
        <button className="cursor-pointer rounded-full bg-walnut px-6 py-3 font-semibold text-oat">Identify</button>
      </form>
      <p>{status}</p>
      {data && (
        <div className="space-y-3">
          {data.results.map((r, i) => (
            <div key={r.label} className={`rounded-3xl p-5 text-oat ${i === 0 ? 'bg-moss' : 'bg-soil'}`}>
              <h2 className="text-2xl">{i === 0 ? 'Best match: ' : ''}{r.label}</h2>
              <p>{r.confidence}% confidence</p>
            </div>
          ))}
          <div className="rounded-3xl bg-walnut p-5 text-oat">
            <h2 className="text-2xl">Treatment tips</h2>
            <ul className="list-disc pl-5">{data.tips.map(t => <li key={t}>{t}</li>)}</ul>
          </div>
        </div>
      )}
    </main>
  )
}