export const filmFilters = {
  all: { label: 'All films', query: {} },
  christmas: { label: 'Christmas', query: { with_keywords: '207317' } },
  halloween: { label: 'Halloween', query: { with_keywords: '3335' } },
  action: { label: 'Action', query: { with_genres: '28' } },
  adventure: { label: 'Adventure', query: { with_genres: '12' } },
  animation: { label: 'Animation', query: { with_genres: '16' } },
  comedy: { label: 'Comedy', query: { with_genres: '35' } },
  crime: { label: 'Crime', query: { with_genres: '80' } },
  drama: { label: 'Drama', query: { with_genres: '18' } },
  family: { label: 'Family', query: { with_genres: '10751' } },
  fantasy: { label: 'Fantasy', query: { with_genres: '14' } },
  horror: { label: 'Horror', query: { with_genres: '27' } },
  mystery: { label: 'Mystery', query: { with_genres: '9648' } },
  romance: { label: 'Romance', query: { with_genres: '10749' } },
  scienceFiction: { label: 'Science fiction', query: { with_genres: '878' } },
  thriller: { label: 'Thriller', query: { with_genres: '53' } },
} satisfies Record<string, { label: string; query: Record<string, string> }>

export type FilmFilter = keyof typeof filmFilters

export function isFilmFilter(value: string): value is FilmFilter {
  return Object.hasOwn(filmFilters, value)
}
