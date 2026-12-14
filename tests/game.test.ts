import assert from 'node:assert/strict'
import test from 'node:test'
import { categories, roundAnswer, spinReel } from '../shared/game'
import type { Film } from '../shared/types'

const film: Film = {
  movie: {
    id: 1, title: 'Example Film', release_date: '1997-07-25', original_language: 'en',
    vote_average: 8, vote_count: 2300, backdrop_path: '/film.jpg', adult: false,
  },
  actors: ['First Actor', 'Second Actor'],
  backdrops: [],
}

test('the reel maps every selected category to the pointer across successive spins', () => {
  let rotation = 0
  for (let index = 0; index < categories.length; index++) {
    const result = spinReel(rotation, () => (index + 0.5) / categories.length)
    assert.equal(result.index, index)
    assert.ok(result.rotation >= rotation + 4 * 360)
    assert.equal((result.rotation + index * 360 / categories.length) % 360, 0)
    rotation = result.rotation
  }
})

test('reveals project only the title and the answer for the selected category', () => {
  assert.deepEqual(roundAnswer(film, 'title'), { title: 'Example Film' })
  assert.deepEqual(roundAnswer(film, 'decade'), { title: 'Example Film', detail: '1990s' })
  assert.deepEqual(roundAnswer(film, 'year-two'), { title: 'Example Film', detail: '1997' })
  assert.deepEqual(roundAnswer(film, 'year-four'), { title: 'Example Film', detail: '1997' })
  assert.deepEqual(roundAnswer(film, 'actor'), { title: 'Example Film', detail: 'First Actor' })
  assert.equal(roundAnswer({ ...film, actors: [] }, 'actor'), undefined)
})
