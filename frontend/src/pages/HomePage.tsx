import React, { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import JobList from '@/components/JobList';
import SearchBar from '@/components/SearchBar';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import Statistics from '@/components/Statistics';
import { useApi } from '@/components/ApiProvider';

const HomePage: React.FC = () => {
  const {
    isFetching,
    isLoading,
    total,
    setFilters,
    loadJobs,
    didRefresh,
  } = useApi();

  const [searchParams] = useSearchParams();
  const initialized = useRef(false);

  // On first ready load, apply any URL filter params and fetch jobs.
  useEffect(() => {
    if (initialized.current || !didRefresh) return;
    initialized.current = true;

    const params = new URLSearchParams(searchParams.toString());
    const allowed = [
      'source', 'category', 'company', 'location', 'experience',
      'job_type', 'remote', 'query', 'sort_by',
    ];
    const urlFilters: Record<string, string> = {};
    allowed.forEach((key) => {
      const value = params.get(key);
      if (value) urlFilters[key] = value;
    });

    if (Object.keys(urlFilters).length > 0) {
      setFilters(urlFilters);
      loadJobs(urlFilters);
    } else {
      loadJobs();
    }
  }, [didRefresh, searchParams, setFilters, loadJobs]);

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors">
      <SearchBar setFilters={setFilters} loadJobs={loadJobs} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mt-6 grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            {(isLoading || (isFetching && total === 0)) ? (
              <SkeletonLoader />
            ) : (
              <JobList />
            )}
          </div>
          <div className="lg:col-span-4">
            <Statistics />
          </div>
        </div>
      </div>
    </main>
  );
};

export default HomePage;