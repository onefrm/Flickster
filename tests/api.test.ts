import assert from 'node:assert/strict'
import test from 'node:test'
import { createApi } from '../server/api'
import type { Film, Pool } from '../shared/types'

const movie = { id: 1, title: 'Test film', release_date: '1999-03-31', original_language: 'en', vote_average: 8, vote_count: 2200, backdrop_path: '/film.jpg', adult: false }
const request = (path: string, method = 'GET') => new Request('http://localhost/api' + path, { method })

test('API fills the pool over multiple pages, enforces the vote floor, caches, and refreshes', async () => {
  let discoveries = 0
  const api = createApi('test-token', async (input, options) => {
    const url = new URL(String(input))
    assert.equal(new Headers(options?.headers).get('Authorization'), 'Bearer test-token')
    assert.equal(url.searchParams.get('without_keywords'), '210024')
    assert.equal(url.searchParams.get('with_original_language'), 'en')
    discoveries++
    assert.equal(url.searchParams.get('vote_count.gte'), '2200')
    const page = Number(url.searchParams.get('page'))
    const results = Array.from({ length: 20 }, (_, i) => ({
      ...movie, id: 1 + (page - 1) * 20 + i,
    }))
    if (page === 1) results.push({ ...movie, id: 999, vote_count: 2199 })
    return Response.json({ total_pages: 25, results })
  })
  const initial = await api(request('/pool'))
  assert.equal(initial.status, 200)
  const pool = await initial.json() as Pool
  assert.equal(pool.movies.length, 500)
  assert.equal(pool.threshold, 2200)
  assert.ok(pool.movies.every(movie => movie.vote_count >= 2200))
  assert.equal(discoveries, 25)
  await api(request('/pool'))
  assert.equal(discoveries, 25)
  await api(request('/pool', 'POST'))
  assert.equal(discoveries, 50)
})

test('genre and seasonal pools use distinct TMDB filters and refresh independently', async () => {
  const discoveries: (string | null)[][] = []
  const api = createApi('test-token', async input => {
    const { searchParams } = new URL(String(input))
    const genre = searchParams.get('with_genres')
    const keyword = searchParams.get('with_keywords')
    discoveries.push([genre, keyword])
    assert.equal(searchParams.get('vote_count.gte'), '2200')
    return Response.json({
      total_pages: 1,
      results: genre ? [{ ...movie, id: 2 }] : keyword ? [] : [movie],
    })
  })
  const pool = async (path: string, method = 'GET') => (await (await api(request(path, method))).json() as Pool).movies
  assert.deepEqual(await pool('/pool'), [movie])
  assert.equal((await pool('/pool?filter=comedy'))[0].id, 2)
  assert.deepEqual(await pool('/pool?filter=christmas'), [])
  assert.deepEqual(await pool('/pool?filter=halloween'), [])
  await pool('/pool?filter=comedy', 'POST')
  await pool('/pool?filter=christmas')
  await pool('/pool')
  assert.equal((await api(request('/pool?filter=toString'))).status, 400)
  assert.deepEqual(discoveries, [[null, null], ['35', null], [null, '207317'], [null, '3335'], ['35', null]])
})

test('details preserves billing order and prefers large text-free backdrops', async () => {
  const api = createApi('test-token', async input => {
    const path = new URL(String(input)).pathname
    if (path.endsWith('/credits')) return Response.json({ cast: [{ name: 'Second', order: 1 }, { name: 'First', order: 0 }] })
    if (path.endsWith('/images')) return Response.json({ backdrops: [
      { file_path: '/small.jpg', width: 700, height: 400, iso_639_1: null, vote_average: 10 },
      { file_path: '/text.jpg', width: 1920, height: 1080, iso_639_1: 'en', vote_average: 10 },
      { file_path: '/plain.jpg', width: 1920, height: 1080, iso_639_1: null, vote_average: 7 },
    ] })
    if (path.endsWith('/search/movie')) return Response.json({ results: [movie] })
    return Response.json({ ...movie, runtime: 121 })
  })
  const result = await api(request('/film/1'))
  assert.equal(result.status, 200)
  const film = await result.json() as Film
  assert.equal(film.movie.runtime, 121)
  assert.deepEqual(film.actors, ['First', 'Second'])
  assert.equal(film.backdrops.length, 2)
  assert.match(film.backdrops[0], /plain.jpg$/)
  const search = await api(request('/search?q=Test'))
  assert.deepEqual(await search.json(), [movie])
})

test('credentials and rate-limit failures are actionable', async () => {
  const configError = await createApi()(request('/pool'))
  assert.equal(configError.status, 503)
  assert.match((await configError.json()).message, /TMDB_READ_ACCESS_TOKEN/)
  const limited = await createApi('test-token', async () => new Response(null, {
    status: 429, headers: { 'Retry-After': '30' },
  }))(request('/pool'))
  assert.equal(limited.status, 429)
  assert.equal(limited.headers.get('Retry-After'), '30')
})
