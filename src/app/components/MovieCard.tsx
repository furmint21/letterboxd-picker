import Image from 'next/image';
import type { EnrichedFilm } from '@/lib/types';

interface Props {
  film: EnrichedFilm;
  highlighted?: boolean;
}

export default function MovieCard({ film, highlighted }: Props) {
  const href = `https://letterboxd.com/film/${film.slug}/`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group relative flex flex-col rounded-xl overflow-hidden border transition-all duration-200 hover:scale-[1.02] hover:shadow-xl hover:shadow-black/40 ${
        highlighted
          ? 'border-accent shadow-lg shadow-accent/20'
          : 'border-white/10 bg-white/5'
      }`}
    >
      {/* Poster */}
      <div className="relative aspect-[2/3] bg-white/5">
        {film.posterUrl ? (
          <Image
            src={film.posterUrl}
            alt={film.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-white/20 text-xs text-center p-2">
            No poster
          </div>
        )}
        {film.tmdbRating && (
          <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-xs font-semibold text-amber-400">
            ★ {film.tmdbRating}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col gap-1 p-3">
        <p className="text-sm font-semibold text-white leading-tight line-clamp-2">
          {film.name}
          {film.year && (
            <span className="text-white/40 font-normal ml-1">({film.year})</span>
          )}
        </p>
        {film.genres.length > 0 && (
          <p className="text-xs text-white/40 truncate">
            {film.genres.slice(0, 3).join(' · ')}
          </p>
        )}
        {film.runtime && (
          <p className="text-xs text-white/30">{film.runtime} min</p>
        )}
        {film.overview && (
          <p className="text-xs text-white/50 line-clamp-3 mt-1">{film.overview}</p>
        )}
      </div>
    </a>
  );
}
