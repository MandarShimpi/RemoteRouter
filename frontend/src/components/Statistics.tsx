import React from 'react';
import { useApi } from '../components/ApiProvider';

/**
 * Statistics section displaying live information from the backend.
 * Shows total jobs, active sources, and last refresh time.
 */
const Statistics: React.FC = () => {
  const { health } = useApi();
  
  return (
    <section className="py-12 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Jobs Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-100/50 p-5 flex items-center gap-3 transform hover:translate-y-[-2] hover:shadow-md transition-transform transition-shadow">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-primary/10 text-primary">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2v-6a2 2 0 00-2-2h2a2 2 0 002-2v-6a2 2 0 002-2h7a2 2 0 002-2v-6a2 2 0 00-2-2h7a2 2 0 002-2v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m9-3a2 2 0 11-4 0 2 2 0 014 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l3 3m0 0l-3 3m3-3h1a4 4 0 014 4v2a4 4 0 01-4 4h-2a4 4 0 01-4-4v-2a4 4 0 014-4z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total jobs</p>
              <p className="text-2xl font-bold text-primary">{health.jobs_cached || 0}</p>
            </div>
          </div>
          
          {/* Active Sources Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-100/50 p-5 flex items-center gap-3 transform hover:translate-y-[-2] hover:shadow-md transition-transform transition-shadow">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-primary/10 text-primary">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13V6a2 2 0 012-2h2a2 2 0 012 2v4.253M12 17h.007" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Active sources</p>
              <p className="text-2xl font-bold text-primary">{health.sources_ok || 0}</p>
            </div>
          </div>
          
          {/* Last Refreshed Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-100/50 p-5 flex items-center gap-3 transform hover:translate-y-[-2] hover:shadow-md transition-transform transition-shadow">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-secondary/10 text-secondary">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.5a2.5 2.5 0 010 5h-1a2.5 2.5 0 010-5H8.5V8zm7.5 0H15m0 0v7.386a2.5 2.5 0 01-2.121.87l-2.5 2.5a2.5 2.5 0 01-2.121-1.875V19.5a2.5 2.5 0 01-5 0v-3.068l-1.057-1.057m14.7 0a2.5 2.5 0 01-2.121.87l-2.5 2.5a2.5 2.5 0 01-2.121-1.875V15a2.5 2.5 0 011.5-3.073l7.5-7.5a2.5 2.5 0 013.072 1.5zM19.5 10a2.5 2.5 0 110 5 2.5 2.5 0 010-5zM4.25 4.25a2.5 2.5 0 110 5 2.5 2.5 0 010-5zm16.696 4.492a2.5 2.5 0 010 5.011l-.43.43m-3.026-3.026a2.5 2.5 0 112.525-3.535l.43.43a2.5 2.5 0 01-1.707 2.206l-1.06 1.06Z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Last refreshed</p>
              <p className="text-xs text-gray-400">{health.fetched_at ? new Date(health.fetched_at).toLocaleString() : 'N/A'}</p>
            </div>
          </div>
          
          {/* Stale indicator */}
          {!health.stale && health.sources_ok > 0 ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-100/50 p-5 transform hover:translate-y-[-2] hover:shadow-md transition-transform transition-shadow">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-green-100/50 text-green-500">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.492a3 3 0 110 5.656l-2.828 2.828a3 3 0 01-5.656 0l-2.828-2.828a3 3 0 110-5.656z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Data freshness</p>
                <p className="text-xs font-medium text-green-600">All sources healthy</p>
              </div>
            </div>
          ) : health.stale && health.sources_ok > 0 ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-100/50 p-5 transform hover:translate-y-[-2] hover:shadow-md transition-transform transition-shadow">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-yellow-100/50 text-yellow-500">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6.364-2.343a5 5 0 117.73 7.732l-2.828-2.828a5 5 0 01-7.73 0L6 21.618l-2.245-2.245a5 5 0 010-7.732l2.828 2.828a5 5 0 017.73 0zM18 6L6 18M6 6l12 12" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Data refresh</p>
                <p className="text-xs font-medium text-yellow-600">Stale data - refreshing</p>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm border border-gray-100/50 p-5 transform hover:translate-y-[-2] hover:shadow-md transition-transform transition-shadow">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-red-100/50 text-red-500">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Service unavailable</p>
                <p className="text-xs font-medium text-red-600">Backend connection failed</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Statistics;