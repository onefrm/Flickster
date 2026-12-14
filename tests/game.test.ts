import assert from 'node:assert/strict'
import test from 'node:test'
import { categories, roundAnswer, spinReel } from '../shared/game'
import type { Film } from '../shared/types'

const film: Film = {
  movie: {
    id: 1, title: 'Example Film', release_date: '1997-07-25', original_language: 'en',
    vote_average: 7.49, runtime: 121, vote_count: 2300, backdrop_path: '/film.jpg', adult: false,
  },
  actors: ['First Actor', 'Second Actor', 'Third Actor', 'Fourth Actor', 'Fifth Actor'],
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
  assert.deepEqual(roundAnswer(film, 'year-four'), { title: 'Example Film', detail: '1997' })
  assert.deepEqual(roundAnswer(film, 'actor'), { title: 'Example Film', actors: film.actors })
  assert.deepEqual(roundAnswer(film, 'rating'), { title: 'Example Film', detail: '7.49 / 10' })
  assert.deepEqual(roundAnswer(film, 'runtime'), { title: 'Example Film', detail: '121 minutes' })
})

test('rounds skip films with incomplete answers and reveal exact threshold values', () => {
  const partial = { ...film, movie: { ...film.movie, runtime: null }, actors: film.actors.slice(0, 4) }
  assert.equal(roundAnswer(partial, 'actor'), undefined)
  assert.equal(roundAnswer(partial, 'runtime'), undefined)
  const equal = { ...film, movie: { ...film.movie, vote_average: 7.5, runtime: 120 } }
  assert.equal(roundAnswer(equal, 'rating')?.detail, '7.5 / 10')
  assert.equal(roundAnswer(equal, 'runtime')?.detail, '120 minutes')
})
