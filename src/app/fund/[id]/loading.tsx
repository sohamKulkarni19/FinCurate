import React from 'react';

export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto pt-2 sm:pt-6 pb-16 space-y-8 animate-pulse">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
          <div className="w-11 h-11 bg-zinc-800 rounded-full shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="h-7 sm:h-8 bg-zinc-800 rounded w-3/4 max-w-md mb-2" />
            <div className="flex flex-wrap gap-2">
              <div className="h-4 bg-zinc-800 rounded w-20" />
              <div className="h-4 bg-zinc-800 rounded w-28" />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between md:justify-end gap-3">
          <div className="w-11 h-11 bg-zinc-800 rounded-xl" />
          <div className="h-11 bg-zinc-800 rounded-xl w-36" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-zinc-900/50 border border-zinc-800 p-5 sm:p-6 rounded-2xl h-32 flex flex-col justify-between">
            <div className="h-4 bg-zinc-800 rounded w-24" />
            <div className="h-8 bg-zinc-800 rounded w-32" />
            <div className="h-3 bg-zinc-800 rounded w-40 max-w-full" />
          </div>
        ))}
      </div>

      <div className="bg-zinc-900/50 border border-zinc-800 p-5 sm:p-6 rounded-2xl h-64">
        <div className="h-6 bg-zinc-800 rounded w-48 max-w-full mb-6" />
        <div className="h-40 bg-zinc-800 rounded w-full" />
      </div>

      <div className="bg-zinc-900/50 border border-zinc-800 p-5 sm:p-6 rounded-2xl h-80 sm:h-96">
        <div className="h-6 bg-zinc-800 rounded w-56 max-w-full mb-6" />
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="h-11 bg-zinc-800 rounded-xl w-full sm:w-44" />
          <div className="h-11 bg-zinc-800 rounded-xl w-full sm:w-64" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-zinc-800 rounded-xl" />
          ))}
        </div>
        <div className="h-36 bg-zinc-800 rounded-xl w-full" />
      </div>
    </div>
  );
}
