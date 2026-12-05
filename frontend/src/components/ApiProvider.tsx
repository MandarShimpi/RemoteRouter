import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { checkHealth, listJobs } from '../utils/apiClient';
import type { HealthResponse } from '../types/jobTypes';
import type { Job, JobFilters } from '../types/jobTypes';

// Context types
interface ApiContextType {
  health: HealthResponse;
  isHealthy: boolean;
  refreshHealth: () => Promise<void>;
  jobs: Job[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading: boolean;
  isFetching: boolean;
  didRefresh: boolean;
  error: string | null;
  lastError: string | null;
  filters: JobFilters;
  setFilters: (filters: JobFilters) => void;
  query: string;
  setQuery: (query: string) => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  loadJobs: (overrideFilters?: JobFilters) => Promise<void>;
  refreshData: () => Promise<void>;
  baseUrl: string;
}

// Create context - internal, not exported
const ApiContext = createContext<ApiContextType | undefined>(undefined);

// useApi hook - internal definition
const useApi = (): ApiContextType => {
  const context = useContext(ApiContext);
  if (!context) {
    throw new Error('useApi must be used within an ApiProvider');
  }
  return context;
}

// API Provider - manages all API state and fetching
const ApiProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  // State initialization
  const [health, setHealth] = useState<HealthResponse>({
    status: 'unavailable',
    jobs_cached: 0,
    fetched_at: null,
    stale: false,
    embeddings: false,
    sources_total: 0,
    sources_ok: 0,
    sources_stale: 0,
  });

  const [isHealthy, setIsHealthy] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [didRefresh, setDidRefresh] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const [filters, setFilters] = useState<JobFilters>({});
  const [query, setQuery] = useState<string>('');

  // Mounted ref - React-recommended pattern for tracking component liveness
  const mountedRef = useRef(true);

  // Initial fetch on mount - handle Render cold start
  useEffect(() => {
    mountedRef.current = true;

    const initializeApp = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const healthData = await checkHealth();

        if (mountedRef.current) {
          setHealth(healthData);
          setIsHealthy(healthData.status === 'ok');

          if (healthData.status === 'ok') {
            setDidRefresh(true);
          }
        }
      } catch (err) {
        if (mountedRef.current) {
          setError('Failed to connect to backend');
          setLastError('Backend connection failed');
          setDidRefresh(true);
        }
      } finally {
        if (mountedRef.current) {
          setIsLoading(false);
        }
      }
    };

    initializeApp();

    return () => {
      mountedRef.current = false;
    };
  }, []); // Empty deps - run once on mount

  // Load jobs with current filters
  const loadJobs = useCallback(async (overrideFilters?: JobFilters) => {
    // Do not gate on `isHealthy`: this callback captures the value from the
    // render in which it was created, so calling it right after setIsHealthy(true)
    // would see the stale `false` and bail out. Callers only invoke it after a
    // successful health check (or explicitly on refresh/retry).
    setIsFetching(true);
    setError(null);

    try {
      const effectiveFilters: JobFilters = {
        ...filters,
        ...(overrideFilters || {}),
        limit: overrideFilters?.limit || pageSize,
        offset: (page - 1) * pageSize,
      };

      const response = await listJobs(effectiveFilters);

      if (mountedRef.current) {
        setJobs(response.jobs);
        setTotal(response.total);
        setTotalPages(Math.ceil(response.total / pageSize));
        setDidRefresh(true);
        setError(null);
      }
    } catch (err: any) {
      console.error('Load jobs error:', err);
      if (mountedRef.current) {
        setError(err.message || 'Failed to load jobs');
        setLastError(err.message || 'Failed to load jobs');
        setJobs([]);
        setTotal(0);
        setTotalPages(1);
      }
    } finally {
      if (mountedRef.current) {
        setIsFetching(false);
      }
    }
  }, [filters, page, pageSize]);

  // Refresh data from backend (force refetch)
  const refreshData = useCallback(async () => {
    setIsFetching(true);
    setError(null);
    setDidRefresh(false);

    try {
      const response = await listJobs({ refresh: true, limit: pageSize, offset: 0 });

      if (mountedRef.current) {
        setJobs(response.jobs);
        setTotal(response.total);
        setTotalPages(Math.ceil(response.total / pageSize));
        setDidRefresh(true);
        setError(null);
      }
    } catch (err: any) {
      console.error('Refresh data error:', err);
      if (mountedRef.current) {
        setError(err.message || 'Failed to refresh data');
        setLastError(err.message || 'Failed to refresh data');
        setJobs([]);
        setTotal(0);
        setTotalPages(1);
      }
    } finally {
      if (mountedRef.current) {
        setIsFetching(false);
      }
    }
  }, [pageSize]);

  // Create context value
  const contextValue = {
    health,
    isHealthy,
    refreshHealth: async () => {
      setIsLoading(true);
      try {
        const healthData = await checkHealth();
        setHealth(healthData);
        setIsHealthy(healthData.status === 'ok');
        if (healthData.status === 'ok') {
          await loadJobs();
        }
      } catch (err) {
        // ignore
      } finally {
        setIsLoading(false);
      }
    },
    jobs,
    total,
    page,
    pageSize,
    totalPages,
    isLoading,
    isFetching,
    didRefresh,
    error,
    lastError,
    filters,
    setFilters,
    query,
    setQuery,
    setPage,
    setPageSize,
    loadJobs,
    refreshData,
    baseUrl: 'https://remoterouter-1.onrender.com',
  };

  return <ApiContext.Provider value={contextValue}>{children}</ApiContext.Provider>;
};

// Export both the component and the hook
export { ApiProvider, useApi };