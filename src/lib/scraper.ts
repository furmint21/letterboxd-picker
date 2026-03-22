import * as cheerio from 'cheerio';

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

async function fetchPage(url: string): Promise<string | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: BROWSER_HEADERS });
      if (res.ok) return await res.text();
      if ([403, 429, 503, 520, 521, 522].includes(res.status)) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        continue;
      }
      return null;
    } catch {
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
  return null;
}

function parseUsername(input: string): string {
  const trimmed = input.trim();
  // Accept full URL: https://letterboxd.com/username/watchlist/...
  const urlMatch = trimmed.match(/letterboxd\.com\/([^/]+)\//);
  if (urlMatch) return urlMatch[1].toLowerCase();
  // Otherwise treat as bare username
  return trimmed.toLowerCase();
}

function getPageCount(html: string): number {
  const $ = cheerio.load(html);
  const pages = $('.paginate-page a')
    .map((_, el) => parseInt($(el).text().replace(/,/g, ''), 10))
    .get()
    .filter((n) => !isNaN(n));
  return pages.length > 0 ? Math.max(...pages) : 1;
}

function parseFilmsFromPage(html: string): { slug: string; name: string }[] {
  const $ = cheerio.load(html);
  const films: { slug: string; name: string }[] = [];
  $('.react-component[data-item-slug]').each((_, el) => {
    const slug = $(el).attr('data-item-slug') || '';
    const name =
      $(el).attr('data-item-name') ||
      $(el).attr('data-item-full-display-name') ||
      '';
    if (slug && name) films.push({ slug, name });
  });
  return films;
}

export async function scrapeWatchlist(
  input: string
): Promise<{ films: { slug: string; name: string }[]; error?: string }> {
  const username = parseUsername(input);
  if (!username) return { films: [], error: 'Could not parse username from input.' };

  const firstUrl = `https://letterboxd.com/${username}/watchlist/`;
  const firstHtml = await fetchPage(firstUrl);
  if (!firstHtml) return { films: [], error: `Could not fetch watchlist for '${username}'.` };

  const $ = cheerio.load(firstHtml);
  const bodyClass = $('body').attr('class') || '';
  if (bodyClass.includes('error')) {
    return { films: [], error: `User '${username}' not found on Letterboxd.` };
  }

  const numPages = getPageCount(firstHtml);
  const films = parseFilmsFromPage(firstHtml);

  if (numPages > 1) {
    const urls = Array.from({ length: numPages - 1 }, (_, i) =>
      `https://letterboxd.com/${username}/watchlist/page/${i + 2}/`
    );
    const pages = await Promise.all(urls.map(fetchPage));
    for (const html of pages) {
      if (html) films.push(...parseFilmsFromPage(html));
    }
  }

  // Deduplicate by slug
  const seen = new Set<string>();
  const deduped = films.filter((f) => {
    if (seen.has(f.slug)) return false;
    seen.add(f.slug);
    return true;
  });

  return { films: deduped };
}
