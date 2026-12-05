import React from 'react';

export const SkeletonJobCard: React.FC = () => (
  <article className="bg-white rounded-lg shadow-sm border-b border-gray-200 p-4 hover:shadow-md transition-shadow">
    <div className="h-6 w-full mb-2 rounded-b animate-pulse" />
    <div className="grid grid-cols-2 gap-2 my-2">
      <div className="h-4 w-2/3 rounded-b animate-pulse" />
      <div className="h-4 w-1/3 rounded-b animate-pulse" />
      <div className="h-4 w-1/2 rounded-b animate-pulse" />
      <div className="h-4 w-full rounded-t animate-pulse" />
    </div>
  </article>
);

/** Skeleton title line */
const SkeletonTitle: React.FC = () => <div className="h-6 w-full rounded-b mb-1 animate-pulse" />;

/** Skeleton text line */
const SkeletonTextLine: React.FC = () => <div className="h-4 w-full rounded-b my-1 animate-pulse" />;

/** Skeleton company line */
const SkeletonCompany: React.FC = () => <div className="h-5 w-2/3 rounded-b mb-1 animate-pulse" />;

/** Skeleton loader with all states */
export const SkeletonLoader: React.FC = () => (
  <div>
    <SkeletonJobCard />
    <SkeletonTitle />
    <SkeletonCompany />
    <SkeletonTextLine />
    <SkeletonTextLine />
  </div>
);

/** Skeleton statistics card */
const SkeletonStat: React.FC = () => (
  <div className="bg-gray-100/50 rounded-lg p-3 text-sm animate-pulse">
    <span className="text-gray-400" /> &times; <span className="mx-2 text-gray-300" />
  </div>
);

/** Skeleton stats grid */
export const SkeletonStats: React.FC = () => (
  <div className="grid grid-cols-3 gap-3">
    <SkeletonStat />
    <SkeletonStat />
    <SkeletonStat />
  </div>
);