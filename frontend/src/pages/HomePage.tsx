import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Briefcase, Building2, Globe2, Layers, Search,
  Code2, Database, ShieldCheck, Cloud, TestTube2, Wrench,
} from 'lucide-react';
import { useApi } from '@/components/ApiProvider';

const CATEGORIES = [
  { name: 'Full-stack Development', icon: Code2, iconClass: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' },
  { name: 'Frontend Development', icon: Code2, iconClass: 'bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400' },
  { name: 'Backend Development', icon: Wrench, iconClass: 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400' },
  { name: 'Data Science', icon: Database, iconClass: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' },
  { name: 'Cybersecurity', icon: ShieldCheck, iconClass: 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400' },
  { name: 'DevOps / Cloud', icon: Cloud, iconClass: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400' },
  { name: 'QA / Testing', icon: TestTube2, iconClass: 'bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400' },
  { name: 'Other Technology', icon: Layers, iconClass: 'bg-slate-50 dark:bg-slate-900/20 text-slate-600 dark:text-slate-400' },
];

const HomePage: React.FC = () => {
  const { health, total, isLoading } = useApi();
  const jobCount = total || health.jobs_cached || 0;

  return (
    <main>
      {/* Hero */}
      <section className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-300 mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              {health.sources_ok || 4} live sources · updated regularly
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
              Find remote tech work,<br />
              <span className="text-blue-600 dark:text-blue-400">without the noise.</span>
            </h1>

            <p className="mt-6 text-lg text-gray-600 dark:text-gray-300 max-w-2xl">
              RemoteRouter aggregates curated technology jobs from multiple sources into one clean,
              searchable feed. Filter by role, stack, and source — no account required.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-5 py-3 text-sm font-medium text-white transition-colors"
              >
                Browse {jobCount > 0 ? `${jobCount} jobs` : 'jobs'} <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="https://remoterouter-1.onrender.com/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-700 px-5 py-3 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Explore the API
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat icon={<Briefcase className="h-5 w-5" />} label="Live jobs" value={isLoading ? '—' : String(jobCount)} />
            <Stat icon={<Globe2 className="h-5 w-5" />} label="Sources" value={`${health.sources_ok || 0}/${health.sources_total || 0}`} />
            <Stat icon={<Building2 className="h-5 w-5" />} label="Categories" value={String(CATEGORIES.length)} />
            <Stat icon={<Search className="h-5 w-5" />} label="Search & filter" value="Instant" />
          </div>
        </div>
      </section>

      {/* Browse by category */}
      <section className="bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Browse by category</h2>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Jump straight to the roles that match your field.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {CATEGORIES.map(({ name, icon: Icon, iconClass }) => (
              <Link
                key={name}
                to={`/jobs?category=${encodeURIComponent(name)}`}
                className="group rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-sm transition-all"
              >
                <div className={`inline-flex rounded-lg p-2 ${iconClass}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {name}
                </h3>
                <span className="mt-2 inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  View jobs <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gray-50 dark:bg-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Ready to find your next role?</h2>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Search across all sources, filter by type and location, and apply directly.
              </p>
            </div>
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-5 py-3 text-sm font-medium text-white transition-colors flex-shrink-0"
            >
              View all jobs <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};

const Stat: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
    <div className="text-blue-600 dark:text-blue-400">{icon}</div>
    <div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{value}</p>
    </div>
  </div>
);

export default HomePage;