import React, { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Layers, Code2, Database, ShieldCheck, Cloud, TestTube2,
  Wrench, SlidersHorizontal, X,
} from 'lucide-react';
import JobList from '@/components/JobList';
import SearchBar from '@/components/SearchBar';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import Statistics from '@/components/Statistics';
import { useApi } from '@/components/ApiProvider';
import type { Job } from '../types/jobTypes';

const CATEGORY_ORDER = [
  'Full-stack Development',
  'Frontend Development',
  'Backend Development',
  'Data Science',
  'Cybersecurity',
  'DevOps / Cloud',
  'QA / Testing',
  'Other Technology',
];

const CATEGORY_META: Record<string, { icon: React.ElementType; accent: string; iconClass: string }> = {
  'Full-stack Development': { icon: Code2, accent: 'border-l-blue-500', iconClass: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' },
  'Frontend Development': { icon: Code2, accent: 'border-l-sky-500', iconClass: 'bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400' },
  'Backend Development': { icon: Wrench, accent: 'border-l-indigo-500', iconClass: 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400' },
  'Data Science': { icon: Database, accent: 'border-l-emerald-500', iconClass: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' },
  'Cybersecurity': { icon: ShieldCheck, accent: 'border-l-rose-500', iconClass: 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400' },
  'DevOps / Cloud': { icon: Cloud, accent: 'border-l-amber-500', iconClass: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400' },
  'QA / Testing': { icon: TestTube2, accent: 'border-l-violet-500', iconClass: 'bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400' },
  'Other Technology': { icon: Layers, accent: 'border-l-slate-500', iconClass: 'bg-slate-50 dark:bg-slate-900/20 text-slate-600 dark:text-slate-400' },
};

const JobsPage: React.FC = () => {
  const {
    isFetching, isLoading, jobs, total, setFilters, loadJobs, didRefresh,
  } = useApi();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current || !didRefresh) return;
    initialized.current = true;

    const params = new URLSearchParams(searchParams.toString());
    const allowed = ['source', 'category', 'company', 'location', 'experience', 'job_type', 'remote', 'query', 'sort_by'];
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

  const activeCategory = searchParams.get('category');
  const clearCategory = () => {
    const params = new URLSearchParams(searchParams);
    params.delete('category');
    setSearchParams(params, { replace: true });
    loadJobs(Object.fromEntries(params.entries()));
  };

  // Group jobs by category
  const grouped = React.useMemo(() => {
    const groups = new Map<string, Job[]>();
    jobs.forEach((job) => {
      const cat = job.category || 'Other Technology';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(job);
    });
    return Array.from(groups.entries()).sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a[0]);
      const ib = CATEGORY_ORDER.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [jobs]);

  return (
    <main className="min-h-screen">
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Browse jobs</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {isLoading ? 'Loading…' : `${total} jobs from 4 sources, grouped by category`}
          </p>
        </div>
      </div>

      <SearchBar setFilters={setFilters} loadJobs={loadJobs} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeCategory && (
          <div className="mb-6 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-gray-500" />
            <span className="text-sm text-gray-600 dark:text-gray-300">
              Filtered by: <strong className="text-gray-900 dark:text-gray-100">{activeCategory}</strong>
            </span>
            <button onClick={clearCategory} className="ml-1 text-gray-400 hover:text-red-500" aria-label="Clear category filter">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {(isLoading || (isFetching && jobs.length === 0)) ? (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8"><SkeletonLoader /></div>
            <div className="lg:col-span-4"><Statistics /></div>
          </div>
        ) : jobs.length === 0 ? (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8"><JobList /></div>
            <div className="lg:col-span-4"><Statistics /></div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-9 space-y-8">
              {grouped.map(([category, categoryJobs]) => {
                const meta = CATEGORY_META[category] || CATEGORY_META['Other Technology'];
                const Icon = meta.icon;
                return (
                  <section key={category}>
                    <div className={`flex items-center gap-3 border-l-4 ${meta.accent} pl-3 mb-4`}>
                      <div className={`rounded-lg p-1.5 ${meta.iconClass}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{category}</h2>
                      <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {categoryJobs.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {categoryJobs.map((job) => (
                        <JobCardCompact key={job.id} job={job} />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
            <div className="lg:col-span-3">
              <div className="sticky top-4"><Statistics /></div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};

const JobCardCompact: React.FC<{ job: Job }> = ({ job }) => {
  const navigate = useNavigate();
  return (
    <article
      onClick={() => navigate(`/jobs/${encodeURIComponent(job.id)}`)}
      className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-sm transition-all cursor-pointer"
    >
      <h3 className="font-medium text-gray-900 dark:text-gray-100 line-clamp-2 text-sm">{job.title}</h3>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{job.company}</p>
      <div className="flex flex-wrap gap-2 mt-2 text-[11px] text-gray-500 dark:text-gray-400">
        {job.location && <span>{job.location}</span>}
        {job.job_type && <span>· {job.job_type}</span>}
        {job.source && <span>· {job.source}</span>}
      </div>
    </article>
  );
};

export default JobsPage;