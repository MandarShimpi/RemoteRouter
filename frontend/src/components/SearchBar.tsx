import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X as IconX, Search as IconSearch, SlidersHorizontal } from 'lucide-react';
import type { JobFilters } from '../utils/apiClient';

interface SearchBarProps {
  setFilters?: (filters: JobFilters) => void;
  loadJobs?: (overrideFilters?: JobFilters) => Promise<void>;
}

const SearchBar: React.FC<SearchBarProps> = ({ setFilters, loadJobs }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [searchInput, setSearchInput] = useState(searchParams.get('query') || '');

  // Debounce the search input (300ms) and sync to URL params + filters
  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      if (searchInput.trim()) {
        params.set('query', searchInput.trim());
      } else {
        params.delete('query');
      }
      setSearchParams(params, { replace: true });
      setFilters?.({ query: searchInput.trim() });
      loadJobs?.({ query: searchInput.trim(), offset: 0 });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const updateFilter = (key: keyof JobFilters, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    setSearchParams(params, { replace: true });
    setFilters?.({ [key]: value } as JobFilters);
    loadJobs?.({ [key]: value, offset: 0 } as JobFilters);
  };

  const selectClass =
    'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 py-1.5 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <section className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 py-4">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="flex-1 max-w-2xl">
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 focus-within:ring-2 focus-within:ring-blue-500">
              <IconSearch className="h-4 w-4 text-gray-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Search by role, company or technology..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="flex-1 py-2 text-sm bg-transparent text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none"
                aria-label="Search jobs"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1"
                  aria-label="Clear search"
                >
                  <IconX className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFiltersPanel((v) => !v)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300 hover:border-blue-500 dark:hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              aria-expanded={showFiltersPanel}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>
            <select
              value={searchParams.get('sort_by') || 'newest'}
              onChange={(e) => updateFilter('sort_by', e.target.value)}
              className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Sort jobs"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="relevance">Relevance</option>
            </select>
          </div>
        </div>

        {showFiltersPanel && (
          <div className="mt-3 p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={searchParams.get('source') || ''}
              onChange={(e) => updateFilter('source', e.target.value)}
              className={selectClass}
              aria-label="Filter by source"
            >
              <option value="">All sources</option>
              <option value="Jobicy">Jobicy</option>
              <option value="RemoteOK">RemoteOK</option>
              <option value="We Work Remotely">We Work Remotely</option>
              <option value="Arbeitnow">Arbeitnow</option>
            </select>
            <select
              value={searchParams.get('category') || ''}
              onChange={(e) => updateFilter('category', e.target.value)}
              className={selectClass}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              <option value="Full-stack Development">Full-stack Development</option>
              <option value="Frontend Development">Frontend Development</option>
              <option value="Backend Development">Backend Development</option>
              <option value="Data Science">Data Science</option>
              <option value="DevOps">DevOps</option>
              <option value="Other Technology">Other Technology</option>
            </select>
            <select
              value={searchParams.get('job_type') || ''}
              onChange={(e) => updateFilter('job_type', e.target.value)}
              className={selectClass}
              aria-label="Filter by job type"
            >
              <option value="">All job types</option>
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Contract">Contract</option>
              <option value="Internship">Internship</option>
            </select>
          </div>
        )}
      </div>
    </section>
  );
};

export default SearchBar;