import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from '../utils/hooks';
import { X as IconX, Search as IconSearch } from 'lucide-react';

interface SearchBarProps {
  debouncedQuery?: string;
  setDebouncedValue?: (value: string) => void;
  setFilters?: (filters: { query?: string; source?: string; category?: string; remote?: string }) => void;
  baseUrl: string;
}

const SearchBar: React.FC<SearchBarProps> = ({
  setFilters,
}: SearchBarProps) => {
  const [searchParams] = useSearchParams();

  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  // Debounced query
  const { value: debouncedQuery, setValue: setDebouncedValue } = useDebounce(
    searchParams.get('query') || '',
    300
  );

  // Update search input when debounced value changes
  useEffect(() => {
    setSearchInput(debouncedQuery ?? '');
  }, [debouncedQuery]);

  // Handle input change
  useEffect(() => {
    setDebouncedValue(searchInput);
  }, [searchInput]);

  // Build search URL for sharing

  return (
    <section className="bg-white/80 backdrop-blur-sm border-b border-gray-100/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: Search */}
          <div className="lg:col-span-6">
            <div className="rounded-lg border border-gray-200 overflow-hidden">
              <div className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <IconSearch className="h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by role, company or technology..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="flex-1 py-2 px-3 rounded-lg text-sm focus-outline-none focus-ring-2 focus-ring-primary focus-ring-50%"
                    aria-label="Search jobs"
                  />
                  {showFiltersPanel && (
                    <button
                      type="button"
                      onClick={() => setShowFiltersPanel(false)}
                      className="ml-2 text-gray-400 hover:text-primary p-1"
                      aria-label="Close filters"
                    >
                      <IconX className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {showFiltersPanel && (
                <div className="p-3 border-t border-gray-100/20">
                  <button onClick={() => setShowFiltersPanel(false)} className="text-sm text-gray-400 hover:text-primary mb-2 flex items-center gap-1">
                    <IconX className="h-4 w-4" /> Close
                  </button>

                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <select
                      onChange={(e) =>
                        setFilters?.({ source: e.target.value }) as any
                      }
                      className="w-full rounded-lg border border-gray-200 py-1 px-2 text-sm focus-outline-none focus-ring-2 focus-ring-primary focus-ring-50%"
                    >
                      <option value="">All sources</option>
                      <option value="Jobicy">Jobicy</option>
                      <option value="RemoteOK">RemoteOK</option>
                      <option value="We Work Remotely">We Work Remotely</option>
                      <option value="Arbeitnow">Arbeitnow</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <select
                      onChange={(e) =>
                        setFilters?.({ category: e.target.value }) as any
                      }
                      className="w-full rounded-lg border border-gray-200 py-1 px-2 text-sm focus-outline-none focus-ring-2 focus-ring-primary focus-ring-50%"
                    >
                      <option value="">All categories</option>
                      <option value="Full-stack Development">Full-stack Development</option>
                      <option value="Frontend Development">Frontend Development</option>
                      <option value="Backend Development">Backend Development</option>
                      <option value="Data Science">Data Science</option>
                      <option value="DevOps">DevOps</option>
                      <option value="Other Technology">Other Technology</option>
                    </select>
                  </div>

                  <div>
                    <select
                      onChange={(e) =>
                        setFilters?.({ remote: e.target.value }) as any
                      }
                      className="w-full rounded-lg border border-gray-200 py-1 px-2 text-sm focus-outline-none focus-ring-2 focus-ring-primary focus-ring-50%"
                    >
                      <option value="">All remote settings</option>
                      <option value="remote">Remote</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="on-site">On-site</option>
                      <option value="true">Any</option>
                      <option value="false">Any</option>
                    </select>
                  </div>
                  <div className="text-xs text-gray-400 mt-2">
                    <kbd className="px-1 py-0.5 rounded text-[0.7em] bg-gray-100">⌘K</kbd> Focus search
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Quick actions */}
          <div className="lg:col-span-6 flex items-center justify-end gap-3">
            <button
              onClick={() => setShowFiltersPanel(true)}
              aria-label="Open filters"
              className="px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-600 hover:border-primary hover:text-primary transition-colors"
            >
              Filters
            </button>

            <select
              onChange={(e) => setFilters?.({ query: e.target.value }) as any}
              className="rounded-lg border border-gray-300 py-2 px-3 text-sm focus-outline-none focus-ring-2 focus-ring-primary focus-ring-50%"
            >
              <option value="">Sort by</option>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="relevance">Relevance</option>
            </select>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SearchBar;