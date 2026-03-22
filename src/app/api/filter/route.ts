import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type { EnrichedFilm } from '@/lib/types';

const client = new Anthropic();

export async function POST(request: NextRequest) {
  let body: { films?: EnrichedFilm[]; query?: string; mode?: 'one' | 'list' };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { films, query, mode = 'list' } = body;
  if (!films || !Array.isArray(films) || films.length === 0) {
    return NextResponse.json({ error: "Missing 'films' array." }, { status: 400 });
  }
  if (!query || typeof query !== 'string') {
    return NextResponse.json({ error: "Missing 'query' string." }, { status: 400 });
  }

  const filmList = films.map((f) => ({
    slug: f.slug,
    name: f.name,
    year: f.year,
    genres: f.genres,
    runtime: f.runtime,
    overview: f.overview,
  }));

  const systemPrompt = `You are a film recommendation assistant. You MUST ONLY recommend films from the user's watchlist below. Never suggest films not in this list.

WATCHLIST (${films.length} films):
${JSON.stringify(filmList, null, 2)}

When responding, output a JSON block at the very end of your response in this exact format:
<slugs>
["slug-one", "slug-two"]
</slugs>

${mode === 'one' ? 'Return exactly 1 slug.' : 'Return up to 20 slugs, best matches first.'}`;

  try {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: query }],
    });

    const text = message.content[0].type === 'text' ? message.content[0].text : '';

    // Parse slugs from <slugs>...</slugs> block
    const match = text.match(/<slugs>\s*([\s\S]*?)\s*<\/slugs>/);
    if (!match) {
      return NextResponse.json({ slugs: [], explanation: text });
    }

    let slugs: string[] = [];
    try {
      slugs = JSON.parse(match[1]);
    } catch {
      slugs = [];
    }

    // Validate: only return slugs that actually exist in the film list
    const validSlugs = new Set(films.map((f) => f.slug));
    const filtered = slugs.filter((s) => validSlugs.has(s));

    return NextResponse.json({ slugs: filtered, explanation: text.replace(/<slugs>[\s\S]*<\/slugs>/, '').trim() });
  } catch (err) {
    console.error('[filter] Claude API error:', err);
    return NextResponse.json({ error: 'AI filter failed.' }, { status: 500 });
  }
}
