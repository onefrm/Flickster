import type { Film } from './types'

export const categories = [
  { id: 'title', label: 'Name of Film', color: '#84e7a8' },
  { id: 'decade', label: 'Decade of Release', color: '#ff92ba' },
  { id: 'year-two', label: 'Year of Release ± 2', color: '#81c7ff' },
  { id: 'year-four', label: 'Year of Release ± 4', color: '#ffd675' },
  { id: 'actor', label: 'Top Billed Actor', color: '#ff92ba' },
] as const

export type Category = typeof categories[number]

export interface RoundAnswer {
  title: string
  detail?: string
}

export function roundAnswer(film: Film, category: Category['id']): RoundAnswer | undefined {
  const title = film.movie.title
  if (category === 'title') return { title }
  if (category === 'actor') {
    const actor = film.actors[0]
    return actor ? { title, detail: actor } : undefined
  }
  const year = film.movie.release_date?.match(/^\d{4}(?=-)/)?.[0]
  if (!year) return undefined
  return { title, detail: category === 'decade' ? year.slice(0, 3) + '0s' : year }
}

export function spinReel(rotation: number, random = Math.random) {
  const index = Math.floor(random() * categories.length)
  const stop = (360 - index * 360 / categories.length) % 360
  const offset = (stop - rotation % 360 + 360) % 360
  return { index, rotation: rotation + 4 * 360 + offset }
}
