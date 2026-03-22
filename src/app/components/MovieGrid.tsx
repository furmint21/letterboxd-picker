import MovieCard from './MovieCard';
import type { EnrichedFilm } from '@/lib/types';

interface Props {
  films: EnrichedFilm[];
  highlightedSlug?: string | null;
}

export default function MovieGrid({ films, highlightedSlug }: Props) {
  if (films.length === 0) return null;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
      {films.map((film) => (
        <MovieCard
          key={film.slug}
          film={film}
          highlighted={film.slug === highlightedSlug}
        />
      ))}
    </div>
  );
}
