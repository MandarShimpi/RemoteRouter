import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApi } from '@/components/ApiProvider';
import { MapPin, Building2, CalendarDays, ArrowLeft, ArrowUpRight, Briefcase } from 'lucide-react';
import { jobDescription } from '../utils/format';
import type { Job } from '../types/jobTypes';

const JobDetails: React.FC = () => {
  const navigate = useNavigate();
  const { jobId } = useParams<{ jobId: string }>();
  const { jobs, lastError, isLoading } = useApi();

  const job: Job | undefined = jobs.find((j) => j.id === decodeURIComponent(jobId || ''));

  if (isLoading && !job) {
    return <div className="p-8 text-center text-gray-500 dark:text-gray-400">Loading job...</div>;
  }

  if (!job) {
    return (
      <div className="max-w-2xl mx-auto p-8 text-center">
        <h3 className="text-lg font-medium text-gray-700 dark:text-gray-200">Job not found</h3>
        {lastError && <p className="mt-2 text-sm text-red-500">{lastError}</p>}
        <button onClick={() => navigate('/jobs')} className="mt-4 text-sm text-blue-600 dark:text-blue-400 hover:underline">
          Back to jobs
        </button>
      </div>
    );
  }

  const description = jobDescription(job.description_text, job.description_html);

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => navigate(-1)}
          className="mb-6 flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to jobs
        </button>

        <article className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 rounded-xl bg-blue-50 dark:bg-blue-900/20 p-3">
                <Briefcase className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 leading-tight">
                  {job.title}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-sm text-gray-500 dark:text-gray-400">
                  {job.company && <span className="flex items-center gap-1"><Building2 className="h-4 w-4" />{job.company}</span>}
                  {job.location && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{job.location}</span>}
                  {job.posted_at && <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />{new Date(job.posted_at).toLocaleDateString()}</span>}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-5">
              {job.job_type && <Badge>{job.job_type}</Badge>}
              {job.experience && <Badge>{job.experience}</Badge>}
              {job.category && <Badge>{job.category}</Badge>}
              <Badge className="bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800">{job.source}</Badge>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {description && (
              <section>
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">About the role</h2>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {description}
                </p>
              </section>
            )}

            {job.extracted_skills && job.extracted_skills.length > 0 && (
              <section className="pt-6 border-t border-gray-200 dark:border-gray-700">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {job.extracted_skills.map((skill) => (
                    <span key={skill} className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-900/20 text-xs text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-900/30">
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}

            <section className="pt-6 border-t border-gray-200 dark:border-gray-700">
              {job.apply_url ? (
                <a
                  href={job.apply_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-5 py-3 text-sm font-medium text-white transition-colors"
                >
                  Apply for this job <ArrowUpRight className="h-4 w-4" />
                </a>
              ) : job.source_url ? (
                <a
                  href={job.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-5 py-3 text-sm font-medium text-white transition-colors"
                >
                  View original listing <ArrowUpRight className="h-4 w-4" />
                </a>
              ) : (
                <p className="text-sm text-gray-400">No apply link available</p>
              )}
              <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">
                Apply links point to the original source listing.
              </p>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
};

const Badge: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <span className={`px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-xs text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 ${className}`}>
    {children}
  </span>
);

export default JobDetails;