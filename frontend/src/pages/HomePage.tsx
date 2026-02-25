import { useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router';
import type { Dataset } from '@/types/data';
import { LoadingSequence } from '@/components/loading/LoadingSequence';
import './HomePage.css';

// -- View card definitions ----------------------------------------------------

interface ViewCard {
  to: string;
  title: string;
  description: string;
  color: string;
  icon: React.ReactNode;
}

const VIEW_CARDS: ViewCard[] = [
  {
    to: '/shape',
    title: 'Priorities',
    description:
      'How each president weighted the issues of their era \u2014 defense, economy, social policy \u2014 in a morphing radar chart.',
    color: 'var(--color-theme-2)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <polygon points="12,2 20,8.5 17,18 7,18 4,8.5" />
        <polygon points="12,7 16,10 14.5,15 9.5,15 8,10" opacity="0.4" />
      </svg>
    ),
  },
  {
    to: '/river',
    title: 'Currents',
    description:
      'The great themes of American discourse \u2014 war, economy, civil rights \u2014 rising and falling across 230+ years.',
    color: 'var(--color-theme-1)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M2 12c3-4 6-4 10 0s7 4 10 0" />
        <path d="M2 16c3-4 6-4 10 0s7 4 10 0" opacity="0.5" />
        <path d="M2 8c3-4 6-4 10 0s7 4 10 0" opacity="0.3" />
      </svg>
    ),
  },
  {
    to: '/map',
    title: 'World Stage',
    description:
      'Every country mentioned in a State of the Union, highlighted on a globe. Watch America\'s attention shift across eras.',
    color: 'var(--color-theme-4)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15 15 0 010 20M12 2a15 15 0 000 20" />
      </svg>
    ),
  },
  {
    to: '/web',
    title: 'Connections',
    description:
      'The people, nations, and institutions that co-appear across speeches \u2014 a network revealing relationships hidden in plain text.',
    color: 'var(--color-theme-3)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="5" r="2" />
        <circle cx="5" cy="18" r="2" />
        <circle cx="19" cy="18" r="2" />
        <circle cx="19" cy="10" r="1.5" opacity="0.5" />
        <line x1="12" y1="7" x2="5" y2="16" />
        <line x1="12" y1="7" x2="19" y2="16" />
        <line x1="5" y1="18" x2="19" y2="18" opacity="0.4" />
        <line x1="12" y1="7" x2="19" y2="10" opacity="0.5" />
      </svg>
    ),
  },
  {
    to: '/stats',
    title: 'Trends',
    description:
      'Speech length, reading level, sentiment, and more \u2014 how the address itself evolved, by the numbers.',
    color: 'var(--color-theme-6)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="3" y="14" width="4" height="8" rx="1" />
        <rect x="10" y="8" width="4" height="14" rx="1" />
        <rect x="17" y="3" width="4" height="19" rx="1" />
      </svg>
    ),
  },
  {
    to: '/data',
    title: 'Open Data',
    description:
      'Download the complete dataset: metadata, extractions, theme scores, and entity graphs. All open source.',
    color: 'var(--color-theme-5)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M12 3v12m0 0l-4-4m4 4l4-4" />
        <path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
      </svg>
    ),
  },
];

// -- Component ----------------------------------------------------------------

function HomePage() {
  const [loading, setLoading] = useState(true);
  const [dataset, setDataset] = useState<Dataset | null>(null);

  const handleLoadingComplete = useCallback((ds: Dataset | null) => {
    setDataset(ds);
    setLoading(false);
  }, []);

  // Compute stats from loaded dataset
  const stats = useMemo(() => {
    if (!dataset) return null;
    const speeches = dataset.metadata;
    const sorted = [...speeches].sort((a, b) => a.year - b.year);
    const minYear = sorted[0]?.year ?? 1790;
    const maxYear = sorted[sorted.length - 1]?.year ?? 2024;
    const uniquePresidents = new Set(speeches.map((s) => s.president)).size;
    return {
      speechCount: speeches.length,
      yearSpan: `${minYear}\u2013${maxYear}`,
      presidentCount: uniquePresidents,
    };
  }, [dataset]);

  // Pick the latest speech as "featured"
  const featuredSpeech = useMemo(() => {
    if (!dataset) return null;
    const sorted = [...dataset.metadata].sort((a, b) => b.year - a.year);
    return sorted[0] ?? null;
  }, [dataset]);

  return (
    <div className="page page--home">
      {loading && <LoadingSequence onComplete={handleLoadingComplete} />}

      {!loading && (
        <>
          {/* Hero section */}
          <section className="home-hero">
            <span className="home-hero-eyebrow">State of the Union Explorer</span>
            <h1 className="home-hero-title">
              230+ years of presidential addresses, analyzed by AI
            </h1>
            <p className="home-hero-subtitle">
              Explore the themes, entities, and rhetoric of every State of the Union
              address from George Washington to today through interactive visualizations.
            </p>

            {stats && (
              <div className="home-hero-stats">
                <div className="home-stat">
                  <span className="home-stat-value">{stats.speechCount}</span>
                  <span className="home-stat-label">Speeches</span>
                </div>
                <div className="home-stat">
                  <span className="home-stat-value">{stats.yearSpan}</span>
                  <span className="home-stat-label">Years</span>
                </div>
                <div className="home-stat">
                  <span className="home-stat-value">{stats.presidentCount}</span>
                  <span className="home-stat-label">Presidents</span>
                </div>
              </div>
            )}
          </section>

          {/* View cards */}
          <section className="home-views">
            <h2 className="home-views-heading">Explore the data</h2>
            <div className="home-views-grid">
              {VIEW_CARDS.map((card) => (
                <Link key={card.to} to={card.to} className="home-card">
                  <div
                    className="home-card-icon"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${card.color} 15%, transparent)`,
                      color: card.color,
                    }}
                  >
                    {card.icon}
                  </div>
                  <span className="home-card-title">{card.title}</span>
                  <span className="home-card-desc">{card.description}</span>
                  <span className="home-card-arrow">&rarr;</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Featured speech */}
          {featuredSpeech && (
            <section className="home-featured">
              <h2 className="home-featured-heading">Latest speech</h2>
              <Link
                to={`/speech/${featuredSpeech.id}`}
                className="home-featured-card"
              >
                <span className="home-featured-year">{featuredSpeech.year}</span>
                <div className="home-featured-info">
                  <span className="home-featured-president">
                    {featuredSpeech.president}
                  </span>
                  <span className="home-featured-title">
                    {featuredSpeech.title}
                  </span>
                </div>
                <span className="home-featured-cta">Read speech &rarr;</span>
              </Link>
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default HomePage;
