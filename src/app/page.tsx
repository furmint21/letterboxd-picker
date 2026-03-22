'use client';

import { useState, useMemo } from 'react';
import WatchlistInput from './components/WatchlistInput';
import MovieGrid from './components/MovieGrid';
import FilterBar from './components/FilterBar';
import ChatPanel from './components/ChatPanel';
import LoadProgress from './components/LoadProgress';
import type { EnrichedFilm } from '@/lib/types';
import { Film, MessageCircle, RotateCcw } from 'lucide-react';

type Tab = 'browse' | 'chat';

export default function Home() {
  const [films, setFilms] = useState<EnrichedFilm[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [filtering, setFiltering] = useState(false);
  const [filteredSlugs, setFilteredSlugs] = useState<string[] | null>(null);
  const [filterExplanation, setFilterExplanation] = useState('');
  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('browse');

  const allGenres = useMemo(() => {
    const set = new Set<string>();
    for (const f of films) for (const g of f.genres) set.add(g);
    return [...set].sort();
  }, [films]);

  const displayFilms = useMemo(() => {
    if (filteredSlugs === null) return films;
    const slugSet = new Set(filteredSlugs);
    return films.filter((f) => slugSet.has(f.slug));
  }, [films, filteredSlugs]);

  async function handleLoad(url: string) {
    setLoading(true);
    setLoadError('');
    setFilms([]);
    setFilteredSlugs(null);
    setHighlightedSlug(null);
    setFilterExplanation('');

    try {
      const res = await fetch(`/api/watchlist?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data.error || 'Something went wrong.');
        return;
      }
      setFilms(data.films);
    } catch {
      setLoadError('Failed to load watchlist. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleFilter(query: string, mode: 'one' | 'list') {
    setFiltering(true);
    setHighlightedSlug(null);
    setFilterExplanation('');

    try {
      const res = await fetch('/api/filter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ films, query, mode }),
      });
      const data = await res.json();
      if (!res.ok) return;

      setFilteredSlugs(data.slugs ?? null);
      setFilterExplanation(data.explanation ?? '');
      if (mode === 'one' && data.slugs?.length === 1) {
        setHighlightedSlug(data.slugs[0]);
      }
    } finally {
      setFiltering(false);
    }
  }

  function handleRandom() {
    if (displayFilms.length === 0) return;
    const pick = displayFilms[Math.floor(Math.random() * displayFilms.length)];
    setHighlightedSlug(pick.slug);
    window.scrollTo({ top: 400, behavior: 'smooth' });
  }

  function handleChatSlugs(slugs: string[]) {
    setFilteredSlugs(slugs.length > 0 ? slugs : null);
    setTab('browse');
  }

  function handleReset() {
    setFilms([]);
    setFilteredSlugs(null);
    setHighlightedSlug(null);
    setLoadError('');
    setFilterExplanation('');
  }

  const loaded = films.length > 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero / input area */}
      <div className="flex flex-col items-center px-4 pt-16 pb-10 text-center">
        <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2 tracking-tight">
          Letterboxd Picker
        </h1>
        <p className="text-white/40 text-sm mb-8 max-w-sm">
          Paste your watchlist URL — get a random pick, filter by mood, or chat with AI.
        </p>

        {!loaded && !loading && (
          <WatchlistInput onSubmit={handleLoad} loading={loading} />
        )}

        {loaded && (
          <div className="flex items-center gap-3">
            <span className="text-white/40 text-sm">{films.length} films loaded</span>
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white/50 hover:text-white border border-white/15 hover:border-white/30 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New search
            </button>
          </div>
        )}

        {loadError && (
          <p className="mt-4 text-red-400 text-sm">{loadError}</p>
        )}
      </div>

      {loading && <LoadProgress total={0} />}

      {/* Main content */}
      {loaded && (
        <div className="flex-1 px-4 pb-16 max-w-7xl mx-auto w-full space-y-6">
          {/* Tab switcher */}
          <div className="flex gap-1 p-1 rounded-xl bg-white/5 border border-white/10 w-fit">
            {(['browse', 'chat'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                  tab === t ? 'bg-accent text-black' : 'text-white/50 hover:text-white'
                }`}
              >
                {t === 'browse' ? <Film className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
                {t}
              </button>
            ))}
          </div>

          {tab === 'browse' && (
            <>
              <FilterBar
                films={displayFilms}
                allGenres={allGenres}
                onFilter={handleFilter}
                onRandom={handleRandom}
                filtering={filtering}
              />

              {filterExplanation && (
                <p className="text-xs text-white/40 italic">{filterExplanation}</p>
              )}

              {filteredSlugs !== null && filteredSlugs.length === 0 ? (
                <p className="text-white/40 text-sm text-center py-12">
                  No films matched. Try a different query.
                </p>
              ) : (
                <MovieGrid films={displayFilms} highlightedSlug={highlightedSlug} />
              )}
            </>
          )}

          {tab === 'chat' && (
            <ChatPanel films={films} onSlugsFound={handleChatSlugs} />
          )}
        </div>
      )}
    </div>
  );
}
