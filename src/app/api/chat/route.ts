import { NextRequest } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type { EnrichedFilm, ChatMessage } from '@/lib/types';

const client = new Anthropic();

export async function POST(request: NextRequest) {
  let body: { films?: EnrichedFilm[]; messages?: ChatMessage[] };
  try {
    body = await request.json();
  } catch {
    return new Response('Invalid JSON body.', { status: 400 });
  }

  const { films, messages } = body;
  if (!films || !Array.isArray(films) || films.length === 0) {
    return new Response("Missing 'films' array.", { status: 400 });
  }
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return new Response("Missing 'messages' array.", { status: 400 });
  }

  const filmList = films.map((f) => ({
    slug: f.slug,
    name: f.name,
    year: f.year,
    genres: f.genres,
    runtime: f.runtime,
    overview: f.overview?.slice(0, 200),
  }));

  const systemPrompt = `You are a friendly film recommendation assistant. The user has a Letterboxd watchlist and wants help picking what to watch.

You MUST ONLY recommend films from the user's watchlist. Never suggest films outside this list.

THEIR WATCHLIST (${films.length} films):
${JSON.stringify(filmList, null, 2)}

When you recommend films, include a JSON block at the end of your message:
<slugs>
["slug-one", "slug-two"]
</slugs>

Be conversational, enthusiastic about cinema, and help them discover films in their own watchlist they might have forgotten about. If asked for a specific genre, mood, or vibe, filter accordingly from the list above.`;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const anthropicStream = await client.messages.create({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1024,
          system: systemPrompt,
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
          stream: true,
        });

        for await (const event of anthropicStream) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        controller.close();
      } catch (err) {
        console.error('[chat] stream error:', err);
        controller.error(err);
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Transfer-Encoding': 'chunked',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
