import { useState } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom'
import { text } from './translations'
import Weather from './pages/Weather'
import Soil from './pages/Soil'
import Identify from './pages/Identify'
import Library from './pages/Library'
import Calendar from './pages/Calendar'
import Harvest from './pages/Harvest'
import Profit from './pages/Profit'
import Market from './pages/Market'
import HarvestCheck from './pages/HarvestCheck'

function Navbar({ t, onToggle }) {
  return (
    <nav className="flex flex-wrap items-center gap-5 px-6 py-5">
      <Link to="/" className="mr-auto font-display text-3xl italic text-walnut">Crop AI</Link>
      {Object.entries(t.pages).map(([key, [name]]) => (
        <NavLink key={key} to={`/${key}`}
          className={({ isActive }) => isActive ? 'font-semibold text-moss underline' : 'font-semibold'}>
          {name}
        </NavLink>
      ))}
      <button onClick={onToggle} className="cursor-pointer rounded-full border-2 border-walnut px-5 py-2 font-semibold text-walnut">
        {t.toggle}
      </button>
    </nav>
  )
}

function Home({ t }) {
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 pb-12">
      <header className="rounded-4xl bg-walnut px-6 py-12 text-center text-oat">
        <h1 className="mb-4 text-5xl">{t.title}</h1>
        <p className="mb-6">{t.subtitle}</p>
        <Link to="/soil" className="inline-block rounded-full bg-oat px-7 py-3 font-semibold text-soil">{t.button}</Link>
      </header>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(t.pages).map(([key, [name, info]], i) => (
          <Link key={key} to={`/${key}`}
            className={`rounded-3xl p-6 text-oat ${i % 2 ? 'bg-soil' : 'bg-moss'}`}>
            <h2 className="mb-2 text-2xl">{name}</h2>
            <p>{info}</p>
          </Link>
        ))}
      </div>
    </main>
  )
}

function Placeholder({ title, note }) {
  return <main className="px-6 py-12 text-center"><h1 className="text-4xl">{title}</h1><p>{note}</p></main>
}

  const pageComponents = {
    weather: <Weather />,
    soil: <Soil />,
    identify: <Identify />,
    library: <Library />,
    calendar: <Calendar />,
    harvest: <Harvest />,
    profit: <Profit />,
    market: <Market />,
    check: <HarvestCheck />,
  }
export default function App() {
  const [lang, setLang] = useState('en')
  const t = text[lang]

  return (
    <BrowserRouter>
      <Navbar t={t} onToggle={() => setLang(lang === 'en' ? 'hi' : 'en')} />
      <Routes>
        <Route path="/" element={<Home t={t} />} />
        {Object.entries(t.pages).map(([key, [name]]) => (
          <Route key={key} path={`/${key}`} element={pageComponents[key] || <Placeholder title={name} note={t.soon} />} />
        ))}
      </Routes>
    </BrowserRouter>
  )
}
