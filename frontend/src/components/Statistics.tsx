import React from 'react';
import { useApi } from './ApiProvider';

/** Compact statistics sidebar with live backend data. */
const Statistics: React.FC = () => {
  const { health, total, isFetching } = useApi();

  return (
    <section className="space-y-3">
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 transition-colors">
        <p className="text-xs text-gray-500 dark:text-gray-400">Total jobs</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
          {isFetching ? '—' : (total || health.jobs_cached || 0)}
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 transition-colors">
        <p className="text-xs text-gray-500 dark:text-gray-400">Active sources</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
          {health.sources_ok || 0}
          <span className="text-sm font-normal text-gray-400 dark:text-gray-500"> / {health.sources_total || 0}</span>
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 transition-colors">
        <p className="text-xs text-gray-500 dark:text-gray-400">Last refreshed</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 break-words">
          {health.fetched_at ? new Date(health.fetched_at).toLocaleString() : 'N/A'}
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 transition-colors">
        <p className="text-xs text-gray-500 dark:text-gray-400">Data freshness</p>
        {health.sources_ok > 0 && !health.stale ? (
          <p className="text-xs font-medium text-green-600 dark:text-green-400 mt-1">All sources healthy</p>
        ) : health.sources_ok > 0 && health.stale ? (
          <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mt-1">Stale data - refreshing</p>
        ) : (
          <p className="text-xs font-medium text-red-600 dark:text-red-400 mt-1">Backend connection failed</p>
        )}
      </div>
    </section>
  );
};

export default Statistics;