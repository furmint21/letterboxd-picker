import { NextRequest, NextResponse } from 'next/server';
import { scrapeWatchlist } from '@/lib/scraper';
import { enrichFilms } from '@/lib/tmdb';

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get('url')?.trim();
  if (!url) {
    return NextResponse.json({ error: "Missing 'url' query parameter." }, { status: 400 });
  }

  const { films, error } = await scrapeWatchlist(url);
  if (error || films.length === 0) {
    return NextResponse.json(
      { error: error || 'No films found on this watchlist.' },
      { status: 404 }
    );
  }

  const enriched = await enrichFilms(films);
  return NextResponse.json({ films: enriched, count: enriched.length });
}
