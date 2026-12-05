import React from 'react';
import { SearchX } from 'lucide-react';
import JobCard from './JobCard';
import { useApi } from './ApiProvider';

const JobList: React.FC = () => {
  const { jobs, total, isFetching, lastError } = useApi();

  const noJobsState = total === 0 && !isFetching;

  return (
    <section className="pb-8">
      {noJobsState && (
        <div className="py-16 text-center">
          <SearchX className="mx-auto mb-4 text-gray-300 dark:text-gray-600 h-12 w-12" />
          <h3 className="text-lg font-medium text-gray-700 dark:text-gray-200 mt-3">
            No jobs found
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Try adjusting your search filters to see more positions.
          </p>
          {lastError && (
            <p className="mt-3 text-sm text-red-500">{lastError}</p>
          )}
        </div>
      )}

      {total > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}

      {total > jobs.length && (
        <p className="mt-4 text-center text-xs text-gray-400 dark:text-gray-500">
          Showing {jobs.length} of {total} jobs
        </p>
      )}
    </section>
  );
};

export default JobList;