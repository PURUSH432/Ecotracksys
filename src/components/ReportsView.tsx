import React, { useState } from 'react';
import { ScreenView, WasteReport } from '../types/ecotrack';
import { ResilientImage } from './ResilientImage';

interface ReportsViewProps {
  reports: WasteReport[];
  onNavigate: (screen: ScreenView) => void;
  onMarkResolved: (id: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  reports,
  onNavigate,
  onMarkResolved,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'resolved'>('all');

  const filtered = reports.filter((r) => {
    if (filter === 'active') return r.status !== 'Resolved';
    if (filter === 'resolved') return r.status === 'Resolved';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto w-full px-4 lg:px-8 pt-4 pb-24 lg:pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-[22px] lg:text-[26px] font-semibold text-on-surface tracking-tight">
            Citizen Waste Reports
          </h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Track cleanup dispatches and submit new neighborhood waste alerts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('report-waste')}
          className="h-11 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-surface-tint transition-colors shrink-0 cursor-pointer whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          <span>New Waste Report</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-surface-container-low rounded-xl mb-5">
        {[
          { id: 'all' as const, label: `All (${reports.length})` },
          {
            id: 'active' as const,
            label: `In Progress (${reports.filter((r) => r.status !== 'Resolved').length})`,
          },
          {
            id: 'resolved' as const,
            label: `Resolved (${reports.filter((r) => r.status === 'Resolved').length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              filter === tab.id
                ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-2xl p-8 text-center shadow-xs">
          <p className="text-sm font-semibold text-on-surface">No reports match this filter</p>
          <p className="text-xs text-on-surface-variant mt-1">
            Switch tabs above or file a new waste hotspot report.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((report) => (
            <article
              key={report.id}
              className="bg-surface-container-lowest rounded-2xl p-4 shadow-xs flex flex-col gap-3.5"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-24 h-20 rounded-xl overflow-hidden bg-surface-container-low shrink-0">
                  <ResilientImage
                    src={report.photoUrl}
                    alt={`${report.category} evidence`}
                    className="w-full h-full object-cover"
                    fallbackIcon="report"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-primary">
                      {report.reportCode || report.id}
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      {report.timestampLabel}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-on-surface mt-0.5 truncate">
                    {report.category}
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5 truncate">
                    {report.address}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1.5 text-[11px]">
                    <span
                      className={`font-semibold ${
                        report.status === 'Resolved'
                          ? 'text-secondary'
                          : report.isUrgent
                          ? 'text-error'
                          : 'text-primary'
                      }`}
                    >
                      {report.status}
                    </span>
                    <span aria-hidden="true" className="text-on-surface-variant">
                      ·
                    </span>
                    <span className="text-on-surface-variant">Priority {report.priority}</span>
                    <span aria-hidden="true" className="text-on-surface-variant">
                      ·
                    </span>
                    <span className="text-secondary font-semibold tabular-nums">
                      +{report.pointsAwarded} pts
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-on-surface-variant leading-relaxed">
                {report.description}
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-surface-container-low text-xs">
                <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                  {report.coordinates}
                </span>
                {report.status !== 'Resolved' ? (
                  <button
                    type="button"
                    onClick={() => onMarkResolved(report.id)}
                    className="text-primary font-semibold hover:underline cursor-pointer"
                  >
                    Mark Verified Clean
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-secondary font-semibold">
                    <span className="material-symbols-outlined material-symbols-filled text-[15px]">
                      verified
                    </span>
                    Cleaned &amp; Verified
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
