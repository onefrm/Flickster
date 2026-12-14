import type { Film } from './types'

export const categories = [
  { id: 'title', label: 'Name of Film', pocket: 'Name of Film', color: '#84e7a8' },
  { id: 'year-four', label: 'Year ± 4', pocket: 'Year ± 4', color: '#ffd675' },
  { id: 'actor', label: 'Top Billed Actor', pocket: 'Top Billed Actor', color: '#ff92ba' },
  { id: 'rating', label: 'Higher or Lower than 7.5 Rating', pocket: 'Rating vs. 7.5', color: '#c6a0ff' },
  { id: 'runtime', label: 'Shorter or Longer than 120 Minutes', pocket: 'Runtime vs. 120 min', color: '#81c7ff' },
] as const

export type Category = typeof categories[number]

export type RoundAnswer =
  | { title: string; detail?: string; actors?: never }
  | { title: string; actors: string[]; detail?: never }

export function roundAnswer(film: Film, category: Category['id']): RoundAnswer | undefined {
  const { title, release_date, vote_average, runtime } = film.movie
  switch (category) {
    case 'title':
      return { title }
    case 'year-four': {
      const year = release_date?.match(/^\d{4}(?=-)/)?.[0]
      return year ? { title, detail: year } : undefined
    }
    case 'actor':
      return film.actors.length >= 5 ? { title, actors: film.actors.slice(0, 5) } : undefined
    case 'rating':
      return Number.isFinite(vote_average) && vote_average > 0 ? { title, detail: `${vote_average.toFixed(1)} / 10` } : undefined
    case 'runtime':
      return typeof runtime === 'number' && Number.isInteger(runtime) && runtime > 0
        ? { title, detail: `${runtime} minutes` }
        : undefined
  }
}

export function spinReel(rotation: number, random = Math.random) {
  const index = Math.floor(random() * categories.length)
  const stop = (360 - index * 360 / categories.length) % 360
  const offset = (stop - rotation % 360 + 360) % 360
  return { index, rotation: rotation + 4 * 360 + offset }
}
