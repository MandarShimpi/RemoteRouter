import React from 'react';
import { Search } from 'lucide-react';
import { Job } from '../types/jobTypes';

interface JobCardProps {
  job: Job;
  onSelect?: () => void;
  showSource?: boolean;
}

const JobCard: React.FC<JobCardProps> = ({
  job,
  onSelect,
  showSource,
}) => {
  const handleSelect = () => {
    onSelect?.();
  };

  return (
    <article
      className="bg-white rounded-lg shadow-sm border-b border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
      onClick={handleSelect}
    >
      <div className="flex items-start gap-3">
        <div className="bg-primary/10 rounded-lg p-2 flex-shrink-0">
          <Search className="h-4 w-4 text-primary" />
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-gray-900 line-clamp-2">
            {job.title}
          </h3>
          {job.company && (
            <p className="text-sm text-gray-500 line-clamp-1 mt-1">
              {job.company}
            </p>
          )}

          {job.location && (
            <p className="text-xs text-gray-400 line-clamp-1 mt-1">
              <span className="mr-1">📍</span>
              {job.location}
            </p>
          )}

          {job.experience && (
            <p className="text-xs text-gray-400 line-clamp-1 mt-1">
              <span className="mr-1">💼</span>
              {job.experience}
            </p>
          )}

          {job.job_type && (
            <p className="text-xs text-gray-400 line-clamp-1 mt-1">
              {job.job_type}
            </p>
          )}

          {showSource && job.source && (
            <p className="text-xs text-gray-400 line-clamp-1 mt-1">
              <span className="mr-1">👥</span>
              {job.source}
            </p>
          )}

          {job.posted_at && (
            <p className="text-xs text-gray-400 line-clamp-1 mt-1">
              <span className="mr-1">📅</span>
              {new Date(job.posted_at).toLocaleDateString()}
            </p>
          )}
        </div>
      </div>
    </article>
  );
};

export default JobCard;