import { pickMovie } from '../shared/selection'
import type { Film, Pool } from '../shared/types'
import { getJson, loadBackdrop, RequestError } from './api'

export type ScreenedFilm = Film & { image: string }

export async function openFilm(id: number, accepts?: (film: Film) => boolean): Promise<ScreenedFilm> {
  const film = await getJson<Film>('/api/film/' + id)
  if (accepts && !accepts(film)) throw new RequestError(422, 'This film is missing the answer for this category.')
  for (const image of film.backdrops) {
    if (await loadBackdrop(image)) return { ...film, image }
  }
  throw new RequestError(422, 'The backdrops for this film could not be loaded.')
}

export async function drawFilm(pool: Pool, used: ReadonlySet<number>, accepts?: (film: Film) => boolean) {
  const excluded = new Set(used)
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = pickMovie(pool.movies, excluded)
    if (!candidate) break
    try {
      return await openFilm(candidate.id, accepts)
    } catch (failure) {
      if (!(failure instanceof RequestError) || ![404, 422].includes(failure.status)) throw failure
      excluded.add(candidate.id)
    }
  }
  throw new Error('No film with a loadable clue was found. Try another selection.')
}
