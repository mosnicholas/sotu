// ---------------------------------------------------------------------------
// WebControls — Sidebar with search, time filter, and stats
// ---------------------------------------------------------------------------

import { useState, useCallback, useMemo } from 'react';
import type { ChangeEvent } from 'react';
import type { EntityGraphNode } from '@/types/data';
import './WebControls.css';

// ---- Time Presets ----------------------------------------------------------

interface TimePreset {
  label: string;
  from: number;
  to: number;
}

const TIME_PRESETS: TimePreset[] = [
  { label: 'All', from: 1790, to: 2024 },
  { label: '1790s', from: 1790, to: 1799 },
  { label: '1800s', from: 1800, to: 1899 },
  { label: '1900-1945', from: 1900, to: 1945 },
  { label: '1946-1989', from: 1946, to: 1989 },
  { label: '1990-2024', from: 1990, to: 2024 },
];

// ---- Props -----------------------------------------------------------------

interface WebControlsProps {
  nodes: EntityGraphNode[];
  /** Visible (active) node count after filtering */
  activeNodeCount: number;
  /** Visible edge count after filtering */
  activeEdgeCount: number;
  /** Current time range */
  yearFrom: number;
  yearTo: number;
  onYearFromChange: (year: number) => void;
  onYearToChange: (year: number) => void;
  /** Search */
  onSearchSelect: (nodeId: string) => void;
  /** Reset */
  onReset: () => void;
}

// ---- Component -------------------------------------------------------------

export function WebControls({
  nodes,
  activeNodeCount,
  activeEdgeCount,
  yearFrom,
  yearTo,
  onYearFromChange,
  onYearToChange,
  onSearchSelect,
  onReset,
}: WebControlsProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setSearchQuery(e.target.value);
    },
    [],
  );

  // Search results: filter nodes by query
  const searchResults = useMemo(() => {
    if (searchQuery.length < 2) return [];
    const q = searchQuery.toLowerCase();
    return nodes
      .filter((n) => n.label.toLowerCase().includes(q))
      .sort((a, b) => b.size - a.size)
      .slice(0, 10);
  }, [nodes, searchQuery]);

  const handleResultClick = useCallback(
    (nodeId: string) => {
      onSearchSelect(nodeId);
      setSearchQuery('');
    },
    [onSearchSelect],
  );

  const handleYearFromInput = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const val = parseInt(e.target.value, 10);
      if (!isNaN(val) && val >= 1790 && val <= 2024) {
        onYearFromChange(val);
      }
    },
    [onYearFromChange],
  );

  const handleYearToInput = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const val = parseInt(e.target.value, 10);
      if (!isNaN(val) && val >= 1790 && val <= 2024) {
        onYearToChange(val);
      }
    },
    [onYearToChange],
  );

  const handlePreset = useCallback(
    (preset: TimePreset) => {
      onYearFromChange(preset.from);
      onYearToChange(preset.to);
    },
    [onYearFromChange, onYearToChange],
  );

  const isPresetActive = useCallback(
    (preset: TimePreset) => {
      return yearFrom === preset.from && yearTo === preset.to;
    },
    [yearFrom, yearTo],
  );

  return (
    <aside className="web-controls">
      {/* Search */}
      <div className="web-controls-section">
        <div className="web-controls-section-title">Search Entities</div>
        <div className="web-controls-search">
          <span className="web-controls-search-icon" aria-hidden="true">
            /
          </span>
          <input
            className="web-controls-search-input"
            type="text"
            placeholder="Search entities..."
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label="Search entities"
          />
          {searchResults.length > 0 && (
            <div className="web-controls-search-results" role="listbox">
              {searchResults.map((node) => (
                <button
                  key={node.id}
                  className="web-controls-search-result"
                  role="option"
                  onClick={() => handleResultClick(node.id)}
                >
                  <span>{node.label}</span>
                  <span className="web-controls-search-result-type">
                    {node.type}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Time Range */}
      <div className="web-controls-section">
        <div className="web-controls-section-title">Time Period</div>
        <div className="web-controls-time-range">
          <div className="web-controls-time-inputs">
            <input
              className="web-controls-time-input"
              type="number"
              min={1790}
              max={2024}
              value={yearFrom}
              onChange={handleYearFromInput}
              aria-label="Year from"
            />
            <span className="web-controls-time-separator">&ndash;</span>
            <input
              className="web-controls-time-input"
              type="number"
              min={1790}
              max={2024}
              value={yearTo}
              onChange={handleYearToInput}
              aria-label="Year to"
            />
          </div>
          <div className="web-controls-time-presets">
            {TIME_PRESETS.map((preset) => (
              <button
                key={preset.label}
                className={`web-controls-time-preset ${
                  isPresetActive(preset)
                    ? 'web-controls-time-preset--active'
                    : ''
                }`}
                onClick={() => handlePreset(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="web-controls-section">
        <div className="web-controls-stats">
          <div className="web-controls-stat">
            <span className="web-controls-stat-label">Nodes</span>
            <span className="web-controls-stat-value">
              {activeNodeCount} / {nodes.length}
            </span>
          </div>
          <div className="web-controls-stat">
            <span className="web-controls-stat-label">Edges</span>
            <span className="web-controls-stat-value">{activeEdgeCount}</span>
          </div>
          <div className="web-controls-stat">
            <span className="web-controls-stat-label">Period</span>
            <span className="web-controls-stat-value">
              {yearFrom}&ndash;{yearTo}
            </span>
          </div>
        </div>
      </div>

      {/* Reset */}
      <button className="web-controls-reset" onClick={onReset}>
        Reset View
      </button>
    </aside>
  );
}
