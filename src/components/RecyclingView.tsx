import React, { useState } from 'react';
import { RECYCLING_RULES } from '../data/initialData';
import { ScreenView } from '../types/ecotrack';

interface RecyclingViewProps {
  onNavigate: (screen: ScreenView) => void;
}

export const RecyclingView: React.FC<RecyclingViewProps> = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRules = RECYCLING_RULES.filter((rule) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      rule.category.toLowerCase().includes(q) ||
      rule.accepted.some((i) => i.toLowerCase().includes(q)) ||
      rule.avoid.some((i) => i.toLowerCase().includes(q))
    );
  });

  return (
    <div className="max-w-7xl mx-auto w-full px-4 lg:px-8 pt-4 pb-24 lg:pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="text-[22px] lg:text-[26px] font-semibold text-on-surface tracking-tight">
            Recycling &amp; Sorting Guide
          </h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Clean plastics increase Oakridge batch recycling purity by up to 90%.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Look up an item (e.g. batteries, pizza box)..."
            aria-label="Search recycling rules"
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-surface-container-lowest text-sm text-on-surface shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {filteredRules.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-2xl p-8 text-center shadow-xs">
          <p className="text-sm font-semibold text-on-surface">
            No sorting rules matched &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-xs text-on-surface-variant mt-1">
            Try searching for bottles, electronics, cardboard, or food scraps.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRules.map((rule) => (
            <section
              key={rule.id}
              className="bg-surface-container-lowest rounded-2xl p-5 shadow-xs flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">{rule.icon}</span>
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-on-surface">{rule.category}</h2>
                    <span className="text-xs font-medium text-primary">{rule.binColor}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-surface-container-low rounded-xl p-3 space-y-1.5">
                  <span className="font-semibold text-primary block">Accepted</span>
                  <ul className="space-y-1 text-on-surface-variant">
                    {rule.accepted.map((item) => (
                      <li key={item} className="flex items-start gap-1.5">
                        <span className="material-symbols-outlined text-[15px] text-primary shrink-0 mt-0.5">
                          check
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-error-container/30 rounded-xl p-3 space-y-1.5">
                  <span className="font-semibold text-error block">Keep Out</span>
                  <ul className="space-y-1 text-on-surface-variant">
                    {rule.avoid.map((item) => (
                      <li key={item} className="flex items-start gap-1.5">
                        <span className="material-symbols-outlined text-[15px] text-error shrink-0 mt-0.5">
                          close
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1 text-xs text-on-surface-variant">
                <p className="leading-relaxed">{rule.purityTip}</p>
                {rule.id === 'ewaste' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('pickups')}
                    className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    Book Pickup
                  </button>
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
