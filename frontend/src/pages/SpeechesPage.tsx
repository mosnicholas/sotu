import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router';
import { loadSpeechMetadata } from '@/lib/data-loader';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import type { SpeechMetadata } from '@/types/data';
import './SpeechesPage.css';

interface PresidentGroup {
  president: string;
  speeches: SpeechMetadata[];
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function SpeechesPage() {
  const [metadata, setMetadata] = useState<SpeechMetadata[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadSpeechMetadata().then((data) => {
      setMetadata(data);
      setLoading(false);
    });
  }, []);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearch(e.target.value);
    },
    [],
  );

  // Sort chronologically (newest first) and filter by search
  const filtered = useMemo(() => {
    if (!metadata) return [];
    const sorted = [...metadata].sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.date.localeCompare(a.date);
    });

    if (!search.trim()) return sorted;

    const q = search.toLowerCase().trim();
    return sorted.filter(
      (s) =>
        s.president.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        String(s.year).includes(q),
    );
  }, [metadata, search]);

  // Group by president (maintaining display order)
  const groups = useMemo(() => {
    const result: PresidentGroup[] = [];
    let current: PresidentGroup | null = null;

    for (const speech of filtered) {
      if (!current || current.president !== speech.president) {
        current = { president: speech.president, speeches: [] };
        result.push(current);
      }
      current.speeches.push(speech);
    }
    return result;
  }, [filtered]);

  if (loading) {
    return (
      <div className="page page--speeches page--speeches-loading">
        <LoadingSpinner size={48} />
      </div>
    );
  }

  return (
    <div className="page page--speeches">
      <header className="speeches-header">
        <div className="speeches-header-top">
          <h1 className="speeches-title">All Speeches</h1>
          <span className="speeches-count">
            {filtered.length} of {metadata?.length ?? 0}
          </span>
        </div>
        <div className="speeches-search-wrap">
          <svg
            className="speeches-search-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="speeches-search"
            placeholder="Filter by president, title, or year..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
      </header>

      {groups.length === 0 && (
        <p className="speeches-empty">No speeches match your search.</p>
      )}

      <div className="speeches-list">
        {groups.map((group) => (
          <section key={group.president + group.speeches[0].year} className="speeches-group">
            <h2 className="speeches-group-name">{group.president}</h2>
            <div className="speeches-group-items">
              {group.speeches.map((speech) => (
                <Link
                  key={speech.id}
                  to={`/speech/${speech.id}`}
                  className="speeches-item"
                >
                  <span className="speeches-item-year">{speech.year}</span>
                  <div className="speeches-item-info">
                    <span className="speeches-item-title">{speech.title}</span>
                    <span className="speeches-item-date">
                      {formatDate(speech.date)}
                    </span>
                  </div>
                  <span className="speeches-item-format">
                    {speech.deliveryFormat}
                  </span>
                  <span className="speeches-item-arrow">&rarr;</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export default SpeechesPage;
