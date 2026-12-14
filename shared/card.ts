export const cardColours = ['green', 'yellow', 'pink', 'purple', 'blue'] as const
type CardColour = typeof cardColours[number]

export interface CardState {
  squares: CardColour[]
  marked: number[]
}

const side = 5
const squareCount = side * side
const positions = Array.from({ length: squareCount }, (_, index) => index)
const neighbours = positions.map(index => positions.filter(other =>
  other !== index
  && Math.abs(Math.floor(index / side) - Math.floor(other / side)) <= 1
  && Math.abs(index % side - other % side) <= 1,
))

function hasSmallGroups(squares: CardColour[]) {
  // Every connected group of at least three has a square with two or more matching neighbours.
  return neighbours.every((adjacent, index) =>
    adjacent.filter(other => squares[index] === squares[other]).length <= 1,
  )
}

export function newCard(random = Math.random): CardState {
  const palette = [...cardColours]
  for (let index = palette.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    const colour = palette[index]
    palette[index] = palette[other]
    palette[other] = colour
  }
  // Start with five of each colour and no matches between neighbours.
  const squares = positions.map(index => palette[(2 * Math.floor(index / side) + index % side) % side])
  for (let attempt = 0; attempt < 150; attempt++) {
    const first = Math.floor(random() * squareCount)
    const second = Math.floor(random() * squareCount)
    if (squares[first] === squares[second]) continue
    const firstColour = squares[first]
    const secondColour = squares[second]
    squares[first] = secondColour
    squares[second] = firstColour
    if (!hasSmallGroups(squares)) {
      squares[first] = firstColour
      squares[second] = secondColour
    }
  }
  return { squares, marked: [] }
}

export function readCard(raw: string | null): CardState {
  if (raw) {
    try {
      const { squares, marked } = JSON.parse(raw) as CardState
      if (Array.isArray(squares) && squares.length === squareCount && cardColours.every(
        colour => squares.filter(square => square === colour).length === side,
      ) && hasSmallGroups(squares)) {
        const marks = Array.isArray(marked) ? marked.filter(index => Number.isInteger(index) && index >= 0 && index < squareCount) : []
        return { squares, marked: [...new Set(marks)] }
      }
    } catch { /* Start a new card if saved data is unreadable. */ }
  }
  return newCard()
}
