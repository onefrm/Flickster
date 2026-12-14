import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Clapperboard, Film as FilmIcon, Info, LoaderCircle, Shuffle, UsersRound } from 'lucide-react'
import { filmFilters, isFilmFilter, type FilmFilter } from '../shared/filters'
import { sessionIds } from '../shared/selection'
import type { Pool } from '../shared/types'
import { getJson } from './api'
import { drawFilm, openFilm, type ScreenedFilm } from './films'
import Game from './Game'
import BingoCard from './BingoCard'
import TestingTools from './TestingTools'

const sessionKey = 'film-bingo-shown'

function readSession() {
  try { return sessionIds(sessionStorage.getItem(sessionKey)) }
  catch { return new Set<number>() }
}

const views = [
  { route: 'game', label: 'Game' },
  { route: 'screening', label: 'Screening Room' },
  { route: 'card', label: 'Bingo Card' },
] as const

function activeView() {
  return views.find(view => '#' + view.route === window.location.hash)?.route ?? 'game'
}

export default function App() {
  const [view, setView] = useState(activeView)
  const [used, setUsed] = useState(readSession)
  const usedRef = useRef(used)
  const [film, setFilm] = useState<ScreenedFilm>()
  const [filter, setFilter] = useState<FilmFilter>('all')
  const [pool, setPool] = useState<Pool>()
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [exhausted, setExhausted] = useState(false)
  const locked = useRef(false)
  const started = useRef(false)

  function saveSession(ids: Set<number>) {
    usedRef.current = ids
    setUsed(ids)
    try { sessionStorage.setItem(sessionKey, JSON.stringify([...ids])) } catch { /* Keep this tab's in-memory history. */ }
  }

  function reset() {
    saveSession(new Set())
    setExhausted(false)
    setError('')
    setNotice('Session history cleared.')
  }

  async function run(mode: 'next' | 'manual' | 'refresh', id?: number, activeFilter = filter) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      let selected: ScreenedFilm | undefined
      if (mode === 'manual' && id !== undefined) {
        if (usedRef.current.has(id)) return
        selected = await openFilm(id)
      } else {
        const catalogue = await getJson<Pool>('/api/pool?filter=' + activeFilter, { method: mode === 'refresh' ? 'POST' : 'GET' })
        setPool(catalogue)
        if (!catalogue.movies.length) {
          setExhausted(false)
          setNotice('No films match this filter. Choose another genre or theme.')
          return
        }
        if (mode === 'refresh') {
          setExhausted(catalogue.movies.every(movie => usedRef.current.has(movie.id)))
          setNotice('Candidate pool refreshed.')
          return
        }
        const finished = catalogue.movies.every(movie => usedRef.current.has(movie.id))
        setExhausted(finished)
        if (finished) return
        selected = await drawFilm(catalogue, usedRef.current)
      }
      if (selected) {
        setFilm(selected)
        saveSession(new Set([...usedRef.current, selected.movie.id]))
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Something went wrong. Please try again.')
    } finally {
      locked.current = false
      setBusy(false)
    }
  }

  useEffect(() => {
    const onHashChange = () => setView(activeView())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (view !== 'screening' || started.current) return
    started.current = true
    void run('next')
  }, [view])

  function changeFilter(value: string) {
    if (!isFilmFilter(value) || value === filter || locked.current) return
    setFilter(value)
    setPool(undefined)
    setFilm(undefined)
    setExhausted(false)
    void run('next', undefined, value)
  }

  const emptyPool = pool?.movies.length === 0
  const current = film?.movie
  const year = current?.release_date?.match(/^\d{4}/)?.[0]
  const poolShown = pool?.movies.filter(movie => used.has(movie.id)).length ?? 0
  return <>
    <header className="masthead"><div className="shell masthead-inner">
      <div className="brand"><span className="brand-icon"><Clapperboard size={22} /></span><span>Flickster <span className="accent">Bingo!</span></span></div>
      <nav className="view-nav" aria-label="View">
        {views.map(({ route, label }) => <a key={route} href={'#' + route}
          aria-current={view === route ? 'page' : undefined}>{label}</a>)}
      </nav>
    </div></header>
    <main className="shell">
      <div className="app-view" hidden={view !== 'game'}><Game filter={filter} /></div>
      {view === 'card' && <BingoCard />}
      <div className="app-view" hidden={view !== 'screening'}>
      <section className="intro">
        <div><h1>Screening Room</h1><p>Discover a film, take in the backdrop, and see who’s on the bill.</p></div>
        <label className="film-filter">
          Genre or theme
          <span className="filter-input">
            <select value={filter} disabled={busy} onChange={event => changeFilter(event.target.value)}>
              <option value="all">All films</option>
              <optgroup label="Seasonal themes">
                <option value="christmas">{filmFilters.christmas.label}</option>
                <option value="halloween">{filmFilters.halloween.label}</option>
              </optgroup>
              <optgroup label="Genres">
                {Object.entries(filmFilters)
                  .filter(([, option]) => 'with_genres' in option.query)
                  .map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
              </optgroup>
            </select>
            <ChevronDown size={17} aria-hidden="true" />
          </span>
        </label>
      </section>
      <section className="screening" aria-label="Current film" aria-busy={busy}>
        <div className={'screen' + (film ? ' has-film' : '')}>
          {film ? <img key={film.image} src={film.image} alt={current?.title + ' film backdrop'} onError={() => {
            if (!locked.current) {
              setFilm(undefined)
              void run('next')
            }
          }} /> : <div className="screen-empty">
            <span className="empty-icon">{busy ? <LoaderCircle size={30} className="spin" /> : <FilmIcon size={34} />}</span>
            <h2>{busy ? 'Loading film' : emptyPool ? 'No matching films' : exhausted ? 'Session complete' : 'Ready when you are'}</h2>
            <p>{busy ? 'Finding a film and its backdrop…' : emptyPool ? 'Try another genre or seasonal theme.' : exhausted ? 'Reset the session to see films again.' : 'Your film backdrop will appear here.'}</p>
          </div>}
          {busy && film && <div className="loading-overlay" role="status"><LoaderCircle size={23} className="spin" /> Loading film…</div>}
        </div>
        <div className="film-bar">
          <div className="film-heading"><span className="eyebrow">NOW SCREENING</span><div className="title-row"><h2>{current?.title ?? 'Awaiting selection'}</h2>{year && <span className="year">{year}</span>}</div></div>
          <div className="next-wrap">
            <button className="primary" disabled={busy || emptyPool} onClick={() => { if (exhausted) reset(); void run('next') }}>
              {busy ? <LoaderCircle size={19} className="spin" /> : <Shuffle size={19} />}
              {busy ? 'Loading…' : exhausted ? 'Reset Session' : error && !film ? 'Try Again' : 'Next Film'}
            </button>
            {pool && <span className="progress">{poolShown} of {pool.movies.length} pool films shown</span>}
          </div>
        </div>
        {error && <div className="message error" role="alert"><Info size={17} /> <span>{error}</span></div>}
        {!error && (exhausted || notice) && <div className="message" role="status">{exhausted ? 'You’ve seen every film in this selection. Switch filters or reset the session.' : notice}</div>}
        <div className="cast">
          <h3><UsersRound size={17} /> Top 5 Billed Actors</h3>
          {film && film.actors.length > 0 && <ol>{film.actors.map((actor, i) => <li key={i}><span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{actor}</li>)}</ol>}
          {(!film || film.actors.length < 5) && <p>{!film ? 'Cast details will appear with the film.' : film.actors.length ? 'TMDB lists fewer than five billed actors for this film.' : 'TMDB did not return billed cast for this film.'}</p>}
        </div>
      </section>
      <TestingTools busy={busy} movie={current} pool={pool} used={used} onSelect={id => void run('manual', id)} onReset={reset} onRefresh={() => void run('refresh')} />
      </div>
      <footer><span>Flickster Bingo!</span><details><summary>About / Credits</summary><div className="credits-panel"><p>Film data and backdrops provided by <a href="https://www.themoviedb.org/">The Movie Database</a>.</p><a href="https://www.themoviedb.org/" aria-label="The Movie Database"><img className="tmdb-logo" alt="TMDB" src="/tmdb.svg" /></a><p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p></div></details></footer>
    </main>
  </>
}
