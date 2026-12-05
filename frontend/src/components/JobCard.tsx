import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Briefcase, CalendarDays, ArrowUpRight } from 'lucide-react';
import type { Job } from '../types/jobTypes';

interface JobCardProps {
  job: Job;
  onSelect?: () => void;
  showSource?: boolean;
}

const JobCard: React.FC<JobCardProps> = ({ job, onSelect, showSource }) => {
  const navigate = useNavigate();

  const handleSelect = () => {
    if (onSelect) {
      onSelect();
      return;
    }
    navigate(`/jobs/${encodeURIComponent(job.id)}`);
  };

  return (
    <article
      className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md hover:border-blue-300 dark:hover:border-blue-600 transition-all cursor-pointer"
      onClick={handleSelect}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleSelect();
        }
      }}
      aria-label={`View details for ${job.title}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="bg-blue-50 dark:bg-blue-900/30 rounded-lg p-2 flex-shrink-0">
            <Briefcase className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>

          <div className="min-w-0">
            <h3 className="font-medium text-gray-900 dark:text-gray-100 line-clamp-2">
              {job.title}
            </h3>
            {job.company && (
              <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-1 mt-1">
                {job.company}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-gray-500 dark:text-gray-400">
              {job.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {job.location}
                </span>
              )}
              {job.experience && (
                <span className="flex items-center gap-1">
                  <Briefcase className="h-3 w-3" />
                  {job.experience}
                </span>
              )}
              {job.job_type && <span>{job.job_type}</span>}
              {showSource && job.source && <span>{job.source}</span>}
              {job.posted_at && (
                <span className="flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />
                  {new Date(job.posted_at).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {job.apply_url && (
          <a
            href={job.apply_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex-shrink-0 p-1.5 rounded-lg text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
            aria-label={`Apply to ${job.title}`}
            title="Apply"
          >
            <ArrowUpRight className="h-4 w-4" />
          </a>
        )}
      </div>
    </article>
  );
};

export default JobCard;