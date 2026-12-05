import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApi } from '@/components/ApiProvider';
import { Mail, Globe } from 'lucide-react';

const JobDetails: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { jobs, lastError, baseUrl } = useApi();

  // Find the job by ID from URL parameter
  const jobId = searchParams.get('id');
  const job = jobs.find((j) => j.id === jobId);

  if (!job) {
    return (
      <div className="p-8">
        <h3 className="text-xl font-medium text-gray-600">Job not found</h3>
        {lastError && <p className="mt-2 text-sm text-red-500">{lastError}</p>}
      </div>
    );
  }

  const handleApply = () => {
    const applyUrl = job.apply_url || `${baseUrl}/jobs/${jobId}`;
    window.open(applyUrl, '_blank');
  };

  return (
    <article className="max-w-2xl mx-auto p-8">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 line-clamp-1">
          {job.title}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          <Globe className="mr-1 h-4 w-4 align-middle" />
          {job.location}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4 mb-6">
        {job.company && (
          <div>
            <span className="text-sm text-gray-500">Company</span>
            <p className="font-medium mt-1">{job.company}</p>
          </div>
        )}

        {job.experience && (
          <div>
            <span className="text-sm text-gray-500">Experience</span>
            <p className="font-medium mt-1">{job.experience}</p>
          </div>
        )}

        {job.job_type && (
          <div>
            <span className="text-sm text-gray-500">Type</span>
            <p className="font-medium mt-1">{job.job_type}</p>
          </div>
        )}

        {job.source && (
          <div>
            <span className="text-sm text-gray-500">Source</span>
            <p className="font-medium mt-1">{job.source}</p>
          </div>
        )}
      </div>

      <div className="mt-6 prose proza:max-w-none">
        {job.description_text && (
          <p dangerouslySetInnerHTML={{ __html: job.description_text }} />
        )}

        {job.apply_url || job.description_html ? (
          <div className="mt-6 pt-6 border-t border-gray-100/50">
            <h3 className="font-medium text-gray-600 mb-3">Apply</h3>
            {job.apply_url && (
              <a
                href={job.apply_url}
                onClick={handleApply}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg border bg-primary/10 px-3 py-2 text-sm text-primary hover:bg-primary/20 transition-colors"
              >
                <Mail className="h-4 w-4 text-primary" />
                View Application
              </a>
            )}

            {job.description_html && (
              <p dangerouslySetInnerHTML={{ __html: job.description_html }} />
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-400 mt-4">No apply links available</p>
        )}
      </div>

      <button
        onClick={() => navigate('/jobs')}
        className="mt-4 w-full rounded-lg border bg-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-300 transition-colors"
        aria-label="Back to jobs list"
      >
        Back to jobs list
      </button>
    </article>
  );
};

export default JobDetails;