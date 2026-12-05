import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApi } from '@/components/ApiProvider';
import { MapPin, Building2, CalendarDays, ArrowLeft, ArrowUpRight } from 'lucide-react';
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
        <button
          onClick={() => navigate('/jobs')}
          className="mt-4 text-sm text-blue-600 dark:text-blue-400 hover:underline"
        >
          Back to jobs
        </button>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={() => navigate(-1)}
        className="mb-6 flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to jobs
      </button>

      <header className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">
          {job.title}
        </h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 text-sm text-gray-500 dark:text-gray-400">
          {job.company && (
            <span className="flex items-center gap-1"><Building2 className="h-4 w-4" />{job.company}</span>
          )}
          {job.location && (
            <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{job.location}</span>
          )}
          {job.posted_at && (
            <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />{new Date(job.posted_at).toLocaleDateString()}</span>
          )}
        </div>
      </header>

      <div className="flex flex-wrap gap-2 mb-6">
        {job.job_type && <span className="px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-xs text-gray-600 dark:text-gray-300">{job.job_type}</span>}
        {job.experience && <span className="px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-xs text-gray-600 dark:text-gray-300">{job.experience}</span>}
        <span className="px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-xs text-gray-600 dark:text-gray-300">{job.source}</span>
      </div>

      {job.description_text && (
        <section className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">About the role</h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300">
            {job.description_text}
          </p>
        </section>
      )}

      {job.extracted_skills && job.extracted_skills.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Skills</h2>
          <div className="flex flex-wrap gap-2">
            {job.extracted_skills.map((skill) => (
              <span key={skill} className="px-2 py-1 rounded-md bg-blue-50 dark:bg-blue-900/30 text-xs text-blue-700 dark:text-blue-300">{skill}</span>
            ))}
          </div>
        </section>
      )}

      <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
        {job.apply_url ? (
          <a
            href={job.apply_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors"
          >
            Apply for this job <ArrowUpRight className="h-4 w-4" />
          </a>
        ) : job.source_url ? (
          <a
            href={job.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors"
          >
            View original listing <ArrowUpRight className="h-4 w-4" />
          </a>
        ) : (
          <p className="text-sm text-gray-400">No apply link available</p>
        )}
      </div>
    </article>
  );
};

export default JobDetails;