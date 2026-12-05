/**
 * API client for RemoteRouter frontend.
 * Provides health check and job listing functions.
 */

// Fall back to the deployed backend when the env var is not set (e.g. local dev).
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://remoterouter-1.onrender.com';

export interface JobFilters {
  source?: string;
  category?: string;
  company?: string;
  location?: string;
  experience?: string;
  job_type?: string;
  remote?: string;
  query?: string;
  sort_by?: string;
  limit?: number;
  offset?: number;
  refresh?: boolean;
  include_expired?: boolean;
}

export interface HealthResponse {
  status: 'ok' | 'unavailable';
  jobs_cached: number;
  fetched_at: string | null;
  stale: boolean;
  embeddings: boolean;
  sources_total: number;
  sources_ok: number;
  sources_stale: number;
}

// Job type - imported from jobTypes.ts for consistency
import type { Job } from '../types/jobTypes';
export type { Job } from '../types/jobTypes';

export interface JobsResponse {
  total: number;
  jobs: Job[];
}

/**
 * Check API health
 */
export async function checkHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/health`);
  if (!res.ok) {
    throw new Error('Backend health check failed');
  }
  return res.json();
}

/**
 * List jobs with filters
 */
export async function listJobs(filters: JobFilters): Promise<JobsResponse> {
  const params = new URLSearchParams();

  if (filters.source) params.append('source', filters.source);
  if (filters.category) params.append('category', filters.category);
  if (filters.company) params.append('company', filters.company);
  if (filters.location) params.append('location', filters.location);
  if (filters.experience) params.append('experience', filters.experience);
  if (filters.job_type) params.append('job_type', filters.job_type);
  if (filters.remote) params.append('remote', filters.remote);
  if (filters.query) params.append('query', filters.query);
  if (filters.sort_by) params.append('sort_by', filters.sort_by);
  if (filters.limit) params.append('limit', String(filters.limit));
  if (filters.offset !== undefined) params.append('offset', String(filters.offset));
  if (filters.refresh) params.append('refresh', 'true');
  if (filters.include_expired) params.append('include_expired', 'true');

  const url = `${API_BASE_URL}/api/jobs?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Failed to fetch jobs');
  }
  return res.json();
}