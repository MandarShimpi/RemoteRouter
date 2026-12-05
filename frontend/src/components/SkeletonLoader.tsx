import React from 'react';

export const SkeletonJobCard: React.FC = () => (
  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
    <div className="h-5 w-3/4 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
    <div className="h-4 w-1/2 rounded bg-gray-200 dark:bg-gray-700 animate-pulse mt-2" />
    <div className="flex gap-3 mt-3">
      <div className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
      <div className="h-3 w-16 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
    </div>
  </div>
);

export const SkeletonLoader: React.FC = () => (
  <div className="space-y-4">
    <SkeletonJobCard />
    <SkeletonJobCard />
    <SkeletonJobCard />
    <SkeletonJobCard />
  </div>
);