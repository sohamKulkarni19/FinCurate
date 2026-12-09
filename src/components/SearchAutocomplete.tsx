'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Loader2, X, AlertCircle } from 'lucide-react';
import { searchSchemes } from '@/app/actions/schemes';
import { useRouter } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';

type Scheme = {
  id: number;
  schemeCode: number;
  name: string;
  category: string | null;
};

export default function SearchAutocomplete() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const router = useRouter();
  const debouncedQuery = useDebounce(query, 300);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchResults() {
      const trimmed = debouncedQuery.trim();
      if (trimmed.length < 2) {
        if (isMounted) {
          setResults([]);
          setErrorMsg(null);
          setIsOpen(false);
          setActiveIndex(-1);
        }
        return;
      }

      if (isMounted) {
        setLoading(true);
        setErrorMsg(null);
      }

      try {
        const data = await searchSchemes(trimmed);
        if (isMounted) {
          setResults(data);
          setIsOpen(true);
          setActiveIndex(data.length > 0 ? 0 : -1);
        }
      } catch (error) {
        console.error('Failed to fetch schemes', error);
        if (isMounted) {
          setResults([]);
          setErrorMsg('Unable to search funds right now. Please try again.');
          setIsOpen(true);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchResults();
    return () => {
      isMounted = false;
    };
  }, [debouncedQuery]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (schemeCode: number) => {
    setIsOpen(false);
    setActiveIndex(-1);
    setQuery('');
    router.push(`/fund/${schemeCode}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || results.length === 0) {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex].schemeCode);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const listboxId = 'scheme-autocomplete-listbox';
  const activeOptionId =
    isOpen && activeIndex >= 0 && results[activeIndex]
      ? `scheme-option-${results[activeIndex].schemeCode}`
      : undefined;

  return (
    <div className="relative w-full max-w-2xl" ref={wrapperRef}>
      <label htmlFor="scheme-autocomplete-input" className="sr-only">
        Search for a mutual fund by name or scheme code
      </label>
      <div className="relative group">
        <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-zinc-400 group-focus-within:text-teal-400 transition-colors" />
        </div>
        <input
          id="scheme-autocomplete-input"
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (results.length > 0 || errorMsg) setIsOpen(true);
          }}
          placeholder="Search for a mutual fund (e.g. 'Parag Parikh Flexi Cap')"
          className="w-full min-h-[44px] bg-zinc-900/60 border border-zinc-800 rounded-2xl py-3 pl-10 pr-12 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/50 transition-all shadow-sm"
        />
        {loading ? (
          <div className="absolute inset-y-0 right-3.5 flex items-center pointer-events-none">
            <Loader2 className="h-4 w-4 text-teal-400 animate-spin" />
          </div>
        ) : query.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setErrorMsg(null);
              setIsOpen(false);
            }}
            aria-label="Clear search"
            className="absolute inset-y-0 right-1 flex items-center justify-center min-w-[44px] text-zinc-400 hover:text-white rounded-xl transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {query.trim().length === 1 && (
        <p className="text-xs text-amber-300 mt-1.5 text-left">
          Type at least 2 characters to search.
        </p>
      )}

      {isOpen && errorMsg && (
        <div
          role="alert"
          className="absolute z-50 w-full mt-2 bg-zinc-900 border border-rose-500/40 rounded-xl shadow-2xl p-4 text-left text-sm text-rose-200 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isOpen && !errorMsg && results.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden backdrop-blur-xl text-left">
          <ul
            id={listboxId}
            role="listbox"
            className="max-h-[360px] overflow-y-auto custom-scrollbar"
          >
            {results.map((scheme, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <li
                  key={scheme.id}
                  id={`scheme-option-${scheme.schemeCode}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(scheme.schemeCode)}
                  className={`px-4 py-3 cursor-pointer border-b border-zinc-800/60 last:border-0 transition-colors ${
                    isSelected ? 'bg-zinc-800/80' : 'hover:bg-zinc-800/50'
                  }`}
                >
                  <div className={`font-medium text-sm ${isSelected ? 'text-teal-300' : 'text-zinc-100'}`}>
                    {scheme.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-xs bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded-md tabular-nums">
                      Code: {scheme.schemeCode}
                    </span>
                    {scheme.category && (
                      <span className="text-xs text-zinc-400 truncate max-w-full">
                        {scheme.category}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {isOpen && !errorMsg && results.length === 0 && !loading && query.trim().length >= 2 && (
        <div className="absolute z-50 w-full mt-2 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl p-4 text-center text-sm text-zinc-300">
          No funds found matching &quot;{query.trim()}&quot;
        </div>
      )}
    </div>
  );
}
