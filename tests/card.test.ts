import assert from 'node:assert/strict'
import test from 'node:test'
import { cardColours, newCard, readCard } from '../shared/card'

test('a shuffled 5 × 5 card has five of each colour', () => {
  const card = newCard(() => 0)
  assert.equal(card.squares.length, 25)
  assert.notDeepEqual(card.squares, newCard(() => 0.99).squares)
  for (const colour of cardColours) {
    assert.equal(card.squares.filter(square => square === colour).length, 5)
  }
})

test('restoring a card retains its arrangement and valid marks', () => {
  const { squares } = newCard()
  assert.deepEqual(readCard(JSON.stringify({ squares, marked: [0, 0, 24, -1, 25, '2'] })), {
    squares,
    marked: [0, 24],
  })
  assert.equal(readCard('{"squares":["pink"]}').squares.length, 25)
})

test('generated cards never have three matching squares connected by edges or corners', () => {
  let seed = 42
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  for (let sample = 0; sample < 100; sample++) {
    const { squares } = newCard(random)
    for (const colour of cardColours) {
      assert.equal(squares.filter(square => square === colour).length, 5)
    }
    for (const [index, colour] of squares.entries()) {
      const matching = squares.filter((other, position) => position !== index && other === colour
        && Math.abs(index % 5 - position % 5) <= 1
        && Math.abs(Math.floor(index / 5) - Math.floor(position / 5)) <= 1)
      assert.ok(matching.length <= 1)
    }
  }
})

test('an old card with a diagonal chain of three is replaced and its marks are cleared', () => {
  const squares = Array.from({ length: 25 }, (_, index) =>
    cardColours[(2 * Math.floor(index / 5) + index % 5) % 5],
  )
  const displaced = squares[6]
  squares[6] = squares[8]
  squares[8] = displaced
  const nextDisplaced = squares[12]
  squares[12] = squares[11]
  squares[11] = nextDisplaced
  assert.equal(squares[0], squares[6])
  assert.equal(squares[6], squares[12])
  const restored = readCard(JSON.stringify({ squares, marked: [0, 6] }))
  assert.notDeepEqual(restored.squares, squares)
  assert.deepEqual(restored.marked, [])
})
