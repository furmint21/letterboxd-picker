import type { EnrichedFilm, RawFilm } from './types';

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';
const BATCH_SIZE = 10;
const BATCH_DELAY_MS = 200;

function getTmdbKey(): string {
  const key = process.env.TMDB_API_KEY;
  if (!key) throw new Error('TMDB_API_KEY is not set');
  return key;
}

function extractYear(slug: string, name: string): string | undefined {
  // Try name first: "Movie Title (2023)"
  const nameMatch = name.match(/\((\d{4})\)\s*$/);
  if (nameMatch) return nameMatch[1];
  // Try slug suffix: "movie-title-2023"
  const slugMatch = slug.match(/-(\d{4})$/);
  return slugMatch ? slugMatch[1] : undefined;
}

function cleanName(name: string): string {
  return name.replace(/\s*\(\d{4}\)\s*$/, '').trim();
}

async function searchTmdb(
  title: string,
  year: string | undefined,
  apiKey: string
): Promise<number | null> {
  const params = new URLSearchParams({
    api_key: apiKey,
    query: title,
    include_adult: 'false',
    language: 'en-US',
    page: '1',
  });
  if (year) params.set('primary_release_year', year);

  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/search/movie?${params}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const results = data.results ?? [];
    if (results.length === 0) return null;

    // Score results: prefer exact title match + year match
    const normalise = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const target = normalise(title);
    let best: { score: number; id: number } | null = null;
    for (const r of results) {
      let score = 0;
      if (normalise(r.title ?? '') === target || normalise(r.original_title ?? '') === target) score += 3;
      if (year && r.release_date?.startsWith(year)) score += 2;
      if (!best || score > best.score) best = { score, id: r.id };
    }
    return best?.id ?? null;
  } catch {
    return null;
  }
}

async function fetchTmdbDetails(
  id: number,
  apiKey: string
): Promise<Partial<EnrichedFilm>> {
  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/movie/${id}?api_key=${apiKey}&language=en-US`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return {};
    const d = await res.json();
    return {
      tmdbId: id,
      year: d.release_date ? parseInt(d.release_date.slice(0, 4), 10) : null,
      posterUrl: d.poster_path ? `${TMDB_IMAGE_BASE}${d.poster_path}` : null,
      overview: d.overview || null,
      tmdbRating: typeof d.vote_average === 'number' ? Math.round(d.vote_average * 10) / 10 : null,
      genres: Array.isArray(d.genres) ? d.genres.map((g: { name: string }) => g.name) : [],
      runtime: typeof d.runtime === 'number' && d.runtime > 0 ? d.runtime : null,
    };
  } catch {
    return {};
  }
}

async function enrichFilm(film: RawFilm, apiKey: string): Promise<EnrichedFilm> {
  const base: EnrichedFilm = {
    slug: film.slug,
    name: film.name,
    year: null,
    posterUrl: null,
    overview: null,
    tmdbRating: null,
    genres: [],
    runtime: null,
    tmdbId: null,
  };

  const year = extractYear(film.slug, film.name);
  const title = cleanName(film.name) || film.slug.replace(/-/g, ' ').replace(/-\d{4}$/, '');

  let id = await searchTmdb(title, year, apiKey);
  // Retry without year if no result
  if (!id && year) id = await searchTmdb(title, undefined, apiKey);
  if (!id) return base;

  const details = await fetchTmdbDetails(id, apiKey);
  return { ...base, ...details };
}

export async function enrichFilms(
  films: RawFilm[]
): Promise<EnrichedFilm[]> {
  const apiKey = getTmdbKey();
  const results: EnrichedFilm[] = [];

  for (let i = 0; i < films.length; i += BATCH_SIZE) {
    const batch = films.slice(i, i + BATCH_SIZE);
    const enriched = await Promise.all(batch.map((f) => enrichFilm(f, apiKey)));
    results.push(...enriched);
    if (i + BATCH_SIZE < films.length) {
      await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
    }
  }

  return results;
}
