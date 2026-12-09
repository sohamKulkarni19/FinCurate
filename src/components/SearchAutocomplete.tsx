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
      if (e.key === 'Escape') setIsOpen(false);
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
          <Search className="h-4 w-4 text-[#8a8f9b] group-focus-within:text-[#2ea89c] transition-colors" />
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
          className="w-full min-h-[44px] bg-[#121417] border border-[#23262d] rounded-lg py-2.5 pl-10 pr-12 text-base sm:text-sm text-[#f2f1ec] placeholder:text-[#8a8f9b] focus:outline-none focus:border-[#2ea89c] transition-colors"
        />
        {loading ? (
          <div className="absolute inset-y-0 right-3.5 flex items-center pointer-events-none">
            <Loader2 className="h-4 w-4 text-[#2ea89c] animate-spin" />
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
            className="absolute inset-y-0 right-1 flex items-center justify-center min-w-[44px] text-[#8a8f9b] hover:text-[#f2f1ec] rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {query.trim().length === 1 && (
        <p className="text-xs text-[#e0b05c] mt-1.5 text-left">
          Type at least 2 characters to search.
        </p>
      )}

      {isOpen && errorMsg && (
        <div
          role="alert"
          className="absolute z-50 w-full mt-2 bg-[#191c21] border border-[#d96b78]/50 rounded-lg shadow-lg p-4 text-left text-sm text-[#f2f1ec] flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-[#d96b78] shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isOpen && !errorMsg && results.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-[#191c21] border border-[#323640] rounded-lg shadow-xl overflow-hidden text-left">
          <ul
            id={listboxId}
            role="listbox"
            className="max-h-[360px] overflow-y-auto custom-scrollbar divide-y divide-[#23262d]"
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
                  className={`px-4 py-3 min-h-[44px] cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#121417]' : 'hover:bg-[#121417]/70'
                  }`}
                >
                  <div className={`font-medium text-sm ${isSelected ? 'text-[#34b89a]' : 'text-[#f2f1ec]'}`}>
                    {scheme.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-[11px] bg-[#0f1114] border border-[#23262d] text-[#a2a6b0] px-2 py-0.5 rounded font-num">
                      Code: {scheme.schemeCode}
                    </span>
                    {scheme.category && (
                      <span className="text-xs text-[#8a8f9b] truncate max-w-full">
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
        <div className="absolute z-50 w-full mt-2 bg-[#191c21] border border-[#323640] rounded-lg shadow-xl p-4 text-center text-sm text-[#a2a6b0]">
          No funds found matching &quot;{query.trim()}&quot;
        </div>
      )}
    </div>
  );
}
