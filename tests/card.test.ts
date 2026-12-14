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
