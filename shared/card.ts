export const cardColours = ['green', 'yellow', 'pink', 'purple', 'blue'] as const
type CardColour = typeof cardColours[number]

export interface CardState {
  squares: CardColour[]
  marked: number[]
}

export function newCard(random = Math.random): CardState {
  const squares = cardColours.flatMap(colour => Array<CardColour>(5).fill(colour))
  for (let index = squares.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    const colour = squares[index]
    squares[index] = squares[other]
    squares[other] = colour
  }
  return { squares, marked: [] }
}

export function readCard(raw: string | null): CardState {
  if (raw) {
    try {
      const { squares, marked } = JSON.parse(raw) as CardState
      if (Array.isArray(squares) && squares.length === 25 && cardColours.every(
        colour => squares.filter(square => square === colour).length === 5,
      )) {
        const marks = Array.isArray(marked) ? marked.filter(index => Number.isInteger(index) && index >= 0 && index < 25) : []
        return { squares, marked: [...new Set(marks)] }
      }
    } catch { /* Start a new card if saved data is unreadable. */ }
  }
  return newCard()
}
