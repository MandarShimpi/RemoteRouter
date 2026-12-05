import React from 'react';
import { useApi } from '../components/ApiProvider';

/**
 * Statistics sidebar displaying live information from the backend.
 * Compact vertical layout designed for the home page sidebar.
 */
const Statistics: React.FC = () => {
  const { health, total, isFetching } = useApi();

  return (
    <section className="space-y-3">
      {/* Total Jobs Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
        <p className="text-xs text-gray-500">Total jobs</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">
          {isFetching ? '—' : (total || health.jobs_cached || 0)}
        </p>
      </div>

      {/* Active Sources Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
        <p className="text-xs text-gray-500">Active sources</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">
          {health.sources_ok || 0}
          <span className="text-sm font-normal text-gray-400"> / {health.sources_total || 0}</span>
        </p>
      </div>

      {/* Last Refreshed Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
        <p className="text-xs text-gray-500">Last refreshed</p>
        <p className="text-xs text-gray-400 mt-1 break-words">
          {health.fetched_at ? new Date(health.fetched_at).toLocaleString() : 'N/A'}
        </p>
      </div>

      {/* Data freshness indicator */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
        <p className="text-xs text-gray-500">Data freshness</p>
        {health.sources_ok > 0 && !health.stale ? (
          <p className="text-xs font-medium text-green-600 mt-1">All sources healthy</p>
        ) : health.sources_ok > 0 && health.stale ? (
          <p className="text-xs font-medium text-amber-600 mt-1">Stale data - refreshing</p>
        ) : (
          <p className="text-xs font-medium text-red-600 mt-1">Backend connection failed</p>
        )}
      </div>
    </section>
  );
};

export default Statistics;