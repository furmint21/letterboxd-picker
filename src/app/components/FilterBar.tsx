'use client';

import { useState, FormEvent } from 'react';
import { Sparkles, Shuffle, Loader2 } from 'lucide-react';
import type { EnrichedFilm } from '@/lib/types';

interface Props {
  films: EnrichedFilm[];
  allGenres: string[];
  onFilter: (query: string, mode: 'one' | 'list') => void;
  onRandom: () => void;
  filtering: boolean;
}

export default function FilterBar({ films, allGenres, onFilter, onRandom, filtering }: Props) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'one' | 'list'>('list');
  const [selectedGenres, setSelectedGenres] = useState<Set<string>>(new Set());

  function toggleGenre(g: string) {
    setSelectedGenres((prev) => {
      const next = new Set(prev);
      if (next.has(g)) next.delete(g); else next.add(g);
      return next;
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parts: string[] = [];
    if (selectedGenres.size > 0) parts.push(`genres: ${[...selectedGenres].join(', ')}`);
    if (query.trim()) parts.push(query.trim());
    const combined = parts.join('. ');
    if (combined) onFilter(combined, mode);
  }

  return (
    <div className="w-full space-y-4">
      {/* Genre chips */}
      {allGenres.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {allGenres.map((g) => (
            <button
              key={g}
              onClick={() => toggleGenre(g)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                selectedGenres.has(g)
                  ? 'bg-accent text-black'
                  : 'bg-white/8 border border-white/15 text-white/60 hover:text-white hover:border-accent/50'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      )}

      {/* Mood/vibe input + controls */}
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          placeholder="Describe a mood, vibe, or what you feel like watching…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 px-4 py-2.5 rounded-xl bg-white/8 border border-white/15 text-white placeholder:text-white/30 text-sm focus:outline-none focus:border-accent transition-colors"
        />

        {/* Mode toggle */}
        <div className="flex rounded-xl border border-white/15 overflow-hidden shrink-0">
          <button
            type="button"
            onClick={() => setMode('list')}
            className={`px-3 py-2 text-xs font-medium transition-colors ${
              mode === 'list' ? 'bg-accent text-black' : 'text-white/50 hover:text-white'
            }`}
          >
            List
          </button>
          <button
            type="button"
            onClick={() => setMode('one')}
            className={`px-3 py-2 text-xs font-medium transition-colors ${
              mode === 'one' ? 'bg-accent text-black' : 'text-white/50 hover:text-white'
            }`}
          >
            One
          </button>
        </div>

        <button
          type="submit"
          disabled={filtering || (!query.trim() && selectedGenres.size === 0)}
          className="px-4 py-2.5 rounded-xl bg-accent text-black font-semibold text-sm hover:bg-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shrink-0"
        >
          {filtering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {filtering ? 'Filtering…' : 'Filter'}
        </button>

        <button
          type="button"
          onClick={onRandom}
          className="px-4 py-2.5 rounded-xl bg-white/8 border border-white/15 text-white/70 hover:text-white font-medium text-sm hover:border-accent/50 transition-colors flex items-center gap-2 shrink-0"
        >
          <Shuffle className="w-4 h-4" />
          Random
        </button>
      </form>

      {films.length > 0 && (
        <p className="text-xs text-white/30">{films.length} films in pool</p>
      )}
    </div>
  );
}
