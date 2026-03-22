export interface RawFilm {
  slug: string;
  name: string;
}

export interface EnrichedFilm {
  slug: string;
  name: string;
  year: number | null;
  posterUrl: string | null;
  overview: string | null;
  tmdbRating: number | null;
  genres: string[];
  runtime: number | null;
  tmdbId: number | null;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
