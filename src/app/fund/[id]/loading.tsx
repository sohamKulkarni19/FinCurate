import React from 'react';

export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto pb-16 space-y-6 sm:space-y-8 animate-pulse">
      <div className="pb-5 border-b border-[#23262d] flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
          <div className="w-11 h-11 bg-[#121417] border border-[#23262d] rounded-lg shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="h-7 sm:h-8 bg-[#121417] rounded w-3/4 max-w-md mb-2" />
            <div className="flex flex-wrap gap-2">
              <div className="h-5 bg-[#121417] rounded w-24" />
              <div className="h-5 bg-[#121417] rounded w-28" />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between md:justify-end gap-3">
          <div className="w-11 h-11 bg-[#121417] border border-[#23262d] rounded-lg" />
          <div className="h-11 bg-[#121417] border border-[#23262d] rounded-lg w-36" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 rounded-xl border border-[#23262d] bg-[#121417] divide-y md:divide-y-0 md:divide-x divide-[#23262d]">
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-5 sm:p-6 h-28 flex flex-col justify-between">
            <div className="h-3.5 bg-[#191c21] rounded w-24" />
            <div className="h-7 bg-[#191c21] rounded w-28" />
            <div className="h-3 bg-[#191c21] rounded w-36 max-w-full" />
          </div>
        ))}
      </div>

      <div className="bg-[#121417] border border-[#23262d] p-5 sm:p-6 rounded-xl h-64">
        <div className="h-5 bg-[#191c21] rounded w-48 max-w-full mb-6" />
        <div className="h-40 bg-[#0f1114] border border-[#23262d] rounded-lg w-full" />
      </div>

      <div className="bg-[#121417] border border-[#23262d] p-5 sm:p-6 rounded-xl h-80 sm:h-96">
        <div className="h-5 bg-[#191c21] rounded w-56 max-w-full mb-6" />
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="h-11 bg-[#0f1114] border border-[#23262d] rounded-lg w-full sm:w-44" />
          <div className="h-11 bg-[#0f1114] border border-[#23262d] rounded-lg w-full sm:w-64" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 bg-[#0f1114] border border-[#23262d] rounded-lg" />
          ))}
        </div>
        <div className="h-36 bg-[#0f1114] border border-[#23262d] rounded-lg w-full" />
      </div>
    </div>
  );
}
