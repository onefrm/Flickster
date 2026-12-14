import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Clapperboard, Eye, LoaderCircle, RotateCw } from 'lucide-react'
import { filmFilters, type FilmFilter } from '../shared/filters'
import { categories, roundAnswer, spinReel, type Category, type RoundAnswer } from '../shared/game'
import { sessionIds } from '../shared/selection'
import type { Pool } from '../shared/types'
import { getJson } from './api'
import CategoryReel, { reelDuration } from './CategoryReel'
import { drawFilm } from './films'

interface Round {
  image: string
  answer: RoundAnswer
}

function categoryHistory(category: Category['id']) {
  try { return sessionIds(sessionStorage.getItem('film-bingo-game-' + category)) }
  catch { return new Set<number>() }
}

export default function Game({ filter }: { filter: FilmFilter }) {
  const [rotation, setRotation] = useState(0)
  const [duration, setDuration] = useState(reelDuration)
  const [selected, setSelected] = useState<number>()
  const [spinning, setSpinning] = useState(false)
  const [loading, setLoading] = useState(false)
  const [round, setRound] = useState<Round>()
  const [revealed, setRevealed] = useState(false)
  const [error, setError] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const history = useRef<Partial<Record<Category['id'], Set<number>>>>({})
  const category = selected === undefined ? undefined : categories[selected]

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function spin() {
    const next = spinReel(rotation)
    const durationMs = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : reelDuration
    setDuration(durationMs)
    setRotation(next.rotation)
    setSelected(undefined)
    setError('')
    setSpinning(durationMs > 0)
    if (durationMs === 0) {
      setSelected(next.index)
      return
    }
    timer.current = window.setTimeout(() => {
      setSelected(next.index)
      setSpinning(false)
    }, durationMs)
  }

  function nextRound() {
    setRound(undefined)
    setRevealed(false)
    setSelected(undefined)
    setRotation(0)
  }

  async function showClue() {
    if (!category || loading) return
    setLoading(true)
    setError('')
    try {
      const pool = await getJson<Pool>('/api/pool?filter=' + filter)
      if (!pool.movies.length) throw new Error('No films match this filter. Choose another genre or theme in the Screening Room.')
      const used = history.current[category.id] ??= categoryHistory(category.id)
      if (pool.movies.every(movie => used.has(movie.id))) {
        throw new Error('You’ve seen all the matching films for this category. Spin again or change the film filter.')
      }
      const film = await drawFilm(pool, used, candidate => Boolean(roundAnswer(candidate, category.id)))
      const answer = roundAnswer(film, category.id)
      if (!answer) throw new Error('This film is missing the answer for this category.')
      setRound({ image: film.image, answer })
      used.add(film.movie.id)
      try { sessionStorage.setItem('film-bingo-game-' + category.id, JSON.stringify([...used])) }
      catch { /* The current game keeps its in-memory history. */ }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The clue could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  const color = category ? { '--category-color': category.color } as CSSProperties : undefined
  return <section className="game" aria-label="Flickster Bingo! game">
    {round && category ? <div className="screening game-round" style={color}>
      <h1 className="category-banner">{category.label}</h1>
      <div className="screen has-film">
        <img src={round.image} alt="Film clue" onError={() => {
          setRound(undefined)
          setRevealed(false)
          setError('This clue image could not be displayed. Show another clue to continue.')
        }} />
      </div>
      <div className="game-answer" aria-live="polite">
        {revealed && <>
          <h2>{round.answer.title}</h2>
          {round.answer.detail && <p>{round.answer.detail}</p>}
          {round.answer.actors && <ol className="game-actors" aria-label="Top five billed actors">
            {round.answer.actors.map((actor, index) => <li key={index}>{actor}</li>)}
          </ol>}
        </>}
      </div>
      <div className="game-controls">
        {revealed
          ? <button className="primary" onClick={nextRound}><RotateCw size={18} /> Next Round</button>
          : <button className="primary" onClick={() => setRevealed(true)}><Eye size={18} /> Reveal Answer</button>}
      </div>
    </div> : <>
      <section className="intro"><div><h1>Category Reel</h1><p>Film pool · {filmFilters[filter].label}</p></div></section>
      <div className="screening reel-panel" aria-busy={loading}>
        <div className="reel-space"><CategoryReel rotation={rotation} duration={duration} selected={selected} /></div>
        <div className="reel-result" style={color} role="status">
          {spinning ? 'Spinning…' : category?.label ?? 'Spin to choose a category'}
        </div>
        <div className="game-controls">
          {category && <button className="primary" disabled={loading} onClick={() => void showClue()}>
            {loading ? <LoaderCircle size={18} className="spin" /> : <Clapperboard size={18} />}
            {loading ? 'Loading Clue…' : 'Show Film Clue'}
          </button>}
          <button className={category ? 'game-secondary' : 'primary'} disabled={spinning || loading} onClick={spin}>
            <RotateCw size={18} /> {category ? 'Spin Again' : 'Spin Reel'}
          </button>
        </div>
        {error && <p className="message error" role="alert">{error}</p>}
      </div>
    </>}
  </section>
}
