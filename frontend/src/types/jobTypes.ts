/**
 * Type definitions for RemoteRouter job data.
 * Matches the backend API models from backend/app/models.py
 */

// Salary information
export interface Salary {
  min: number | null;
  max: number | null;
  currency: string | null;
  period: string | null;
}

// Source status information
export interface SourceStatus {
  source: string;
  ok: boolean;
  job_count: number;
  error: string | null;
  fetched_at: string | null;
  stale: boolean;
  last_success_at: string | null;
  fetched_count: number;
  retained_count: number;
  duration_ms: number | null;
}

// Job model - matches backend Job model
export interface Job {
  id: string;
  source: string;
  source_id: string | null;
  source_url: string;
  apply_url: string | null;
  title: string;
  company: string;
  location: string | null;
  remote: boolean | null;
  category: string;
  experience: string | null;
  job_type: string | null;
  source_tags: string[];
  extracted_skills: string[];
  description_text: string;
  description_html: string | null;
  posted_at: string;
  expires_at: string | null;
  salary: Salary | null;
  fetched_at: string;
  also_sources: SourceReference[];
}

// Source reference from deduplication
export interface SourceReference {
  source: string;
  source_url: string | null;
  apply_url: string | null;
  source_id: string | null;
}

// Jobs response from API
export interface JobsResponse {
  jobs: Job[];
  total: number;
  count: number;
  limit: number;
  offset: number;
  sources: SourceStatus[];
  fetched_at: string;
  stale: boolean;
  duplicates_removed: number;
}

// Health response from API
export interface HealthResponse {
  status: string;
  jobs_cached: number;
  fetched_at: string | null;
  stale: boolean;
  embeddings: boolean;
  sources_total: number;
  sources_ok: number;
  sources_stale: number;
}

// Filter parameters
export interface JobFilters {
  source?: string;
  category?: string;
  company?: string;
  location?: string;
  experience?: string;
  job_type?: string;
  remote?: string;
  query?: string;
  sort_by?: 'newest' | 'oldest' | 'relevance';
  limit?: number;
  offset?: number;
  refresh?: boolean;
  include_expired?: boolean;
}

// Pagination state
export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

// Search and filter state
export interface SearchState {
  query: string;
  filters: JobFilters;
  setQuery: (query: string) => void;
  setFilter: (key: keyof JobFilters, value: string) => void;
  clearFilters: () => void;
}