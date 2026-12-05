import React, { useEffect } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { useDebounce } from '../utils/hooks';
import JobList from '@/components/JobList';
import SearchBar from '@/components/SearchBar';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import Statistics from '@/components/Statistics';
import { useApi } from '@/components/ApiProvider';

const HomePage: React.FC = () => {
  const {
    isFetching,
    total,
    filters,
    setFilters,
    baseUrl
  } = useApi();

  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Debounced query
  const { value: debouncedQuery, setValue: setDebouncedValue } = useDebounce(
    searchParams.get('query') || '',
    300
  );

  // Extract filters
  const { source, category, company, location: loc, experience, job_type, remote, sort_by } = filters;

  // Handle URL parameter changes
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get('query') || '';
    setDebouncedValue(q);

    // Update filters from URL
    const newFilters: Record<string, string> = {};
    if (params.get('source')) newFilters.source = params.get('source')!;
    if (params.get('category')) newFilters.category = params.get('category')!;
    if (params.get('company')) newFilters.company = params.get('company')!;
    if (params.get('location')) newFilters.location = params.get('location')!;
    if (params.get('experience')) newFilters.experience = params.get('experience')!;
    if (params.get('job_type')) newFilters.job_type = params.get('job_type')!;
    if (params.get('remote')) newFilters.remote = params.get('remote')!;
    if (params.get('sort_by')) newFilters.sort_by = params.get('sort_by')!;

    if (Object.keys(newFilters).length > 0) {
      setFilters(newFilters as any);
    }
  }, [location.search, setFilters, setDebouncedValue]);

  

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SearchBar
          debouncedQuery={debouncedQuery}
          setDebouncedValue={setDebouncedValue}
          setFilters={setFilters}
          baseUrl={baseUrl}
        />

        <div className="mt-4 grid lg:grid-cols-12 gap-6">
          {/* Left: Job Listings */}
          <div className="lg:col-span-8">
            {isFetching && total === 0 && !debouncedQuery && !source && !category && !company && !loc && !experience && !job_type && !remote && !sort_by ? (
              <SkeletonLoader />
            ) : (
              <JobList />
            )}
          </div>

          {/* Right: Statistics */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-4">
            <Statistics />
          </div>
        </div>
      </div>
    </main>
  );
};

export default HomePage;