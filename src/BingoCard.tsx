import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { newCard, readCard } from '../shared/card'

const storageKey = 'flickster-bingo-card-v1'

export default function BingoCard() {
  const [card, setCard] = useState(() => {
    try { return readCard(localStorage.getItem(storageKey)) }
    catch { return newCard() }
  })
  const [answer, setAnswer] = useState('')
  const answerDialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(card)) }
    catch { /* The current page can still hold the card in memory. */ }
  }, [card])

  function toggle(index: number) {
    setCard(current => ({
      ...current,
      marked: current.marked.includes(index)
        ? current.marked.filter(mark => mark !== index)
        : [...current.marked, index],
    }))
  }

  function clearMarks() {
    if (window.confirm('Clear all marks on this bingo card?')) {
      setCard(current => ({ ...current, marked: [] }))
    }
  }

  function shuffleColours() {
    if (card.marked.length && !window.confirm('Shuffle the colours and clear all marks?')) return
    setCard(newCard())
  }

  return <section className="bingo-card" aria-labelledby="card-title">
    <header className="card-header">
      <div><h1 id="card-title">Bingo Card</h1><p>Tap a square to mark or unmark it.</p></div>
      <div className="card-actions">
        <button className="game-secondary" onClick={shuffleColours}>Shuffle Colours</button>
        <button className="game-secondary" disabled={!card.marked.length} onClick={clearMarks}>Clear</button>
      </div>
    </header>
    <div className="card-grid-space"><div className="card-grid">
      {card.squares.map((colour, index) => {
        const marked = card.marked.includes(index)
        return <button key={index} type="button" className={`card-square card-${colour}`}
          aria-label={`${colour}, row ${Math.floor(index / 5) + 1}, column ${index % 5 + 1}`}
          aria-pressed={marked} onClick={() => toggle(index)}>
          {marked && <X aria-hidden="true" />}
        </button>
      })}
    </div></div>
    <form className="card-answer" onSubmit={event => {
      event.preventDefault()
      if (answer.trim()) answerDialog.current?.showModal()
    }}>
      <label htmlFor="card-answer">Your answer</label>
      <div>
        <input id="card-answer" value={answer} onChange={event => setAnswer(event.target.value)} maxLength={160} autoComplete="off" />
        <button className="primary" disabled={!answer.trim()}>Show Answer</button>
      </div>
    </form>
    <dialog ref={answerDialog} className="card-answer-dialog" aria-label="Your answer">
      <p>{answer.trim()}</p>
      <form method="dialog"><button className="game-secondary">Close</button></form>
    </dialog>
  </section>
}
