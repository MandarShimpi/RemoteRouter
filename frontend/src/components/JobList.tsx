import React from 'react';
import type { Job } from '../types/jobTypes';
import JobCard from './JobCard';
import { useApi } from '../components/ApiProvider';

const JobList: React.FC = () => {
  const {
    jobs,
    total,
    isFetching,
    error: _errorState,
    lastError
  } = useApi();
  ;(jobs[0] as Job);

  const noJobsState = total === 0 && !isFetching;

  return (
    <section className="pt-4 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {noJobsState && (
          <div className="col-span-full py-12 text-center">
            <svg
              className="mx-auto mb-4 text-gray-400 h-12 w-12"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2v-6a2 2 0 00-2-2h2a2 2 0 002-2v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2H9m9-3a2 2 0 11-4 0 2 2 0 014 0zM15 10l3 3m0 0l-3 3m3-3h1a4 4 0 014 4v2a4 4 0 01-4 4h-2a4 4 0 01-4-4v-2a4 4 0 014-4z"
              />
            </svg>
            <h3 className="text-xl font-medium text-gray-600 mt-3">No jobs found</h3>
            <p className="text-muted-foreground mt-1">
              Try adjusting your search filters or clear all filters to see all available positions.
            </p>
            {lastError && (
              <p className="mt-3 text-sm text-red-500">{lastError}</p>
            )}
          </div>
        )}

        {total > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-5">
            {jobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                onSelect={() => {}}
                showSource={false}
              />
            ))}
          </div>
        )}

        {total === 0 && isFetching && (
          <div className="col-span-full py-12 text-center">
            <svg
              className="mx-auto mb-4 text-gray-400 h-12 w-12"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2v-6a2 2 0 00-2-2h2a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2H9m9-3a2 2 0 11-4 0 2 2 0 014 0zM15 10l3 3m0 0l-3 3m3-3h1a4 4 0 014 4v2a4 4 0 01-4 4h-2a4 4 0 01-4-4v-2a4 4 0 014-4z"
              />
            </svg>
            <p className="text-muted-foreground mt-3">
              No jobs match your criteria. Try adjusting your search filters.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default JobList;