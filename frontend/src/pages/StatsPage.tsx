import { useState, useEffect, useMemo } from 'react';
import type {
  SpeechExtraction,
  ThemeTaxonomy,
  SpeechThemeMatrix,
  SpeechMetadata,
} from '@/types/data';
import {
  loadSpeechMetadata,
  loadThemeTaxonomy,
  loadSpeechThemeMatrix,
  loadSpeechExtractions,
  deriveThemesFromScores,
} from '@/lib/data-loader';
import {
  TimeSeriesChart,
  type DataPoint,
  type Series,
} from '@/components/stats/TimeSeriesChart';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import '@/components/stats/StatsPage.css';

// ---------------------------------------------------------------------------
// Data loading state
// ---------------------------------------------------------------------------

interface StatsData {
  metadata: SpeechMetadata[];
  taxonomy: ThemeTaxonomy;
  scoreMatrix: SpeechThemeMatrix;
  extractions: Record<string, SpeechExtraction>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Count words by splitting on whitespace */
function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Estimate word count from extraction data when raw text is not available.
 * Uses the summary length as a rough proxy -- a typical summary runs about
 * 3-5% of the full speech text.
 */
function estimateWordCount(extraction: SpeechExtraction): number {
  const summaryWords = countWords(extraction.summary);
  return Math.round(summaryWords * 25);
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function StatsPage() {
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load all required data
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [metadata, taxonomy, scoreMatrix] = await Promise.all([
          loadSpeechMetadata(),
          loadThemeTaxonomy(),
          loadSpeechThemeMatrix(),
        ]);

        // Load extractions for speeches that have them in the score matrix
        const speechIds = Object.keys(scoreMatrix);
        const extractions = await loadSpeechExtractions(speechIds);

        if (!cancelled) {
          setData({ metadata, taxonomy, scoreMatrix, extractions });
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load data');
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // -----------------------------------------------------------------------
  // Compute chart data
  // -----------------------------------------------------------------------

  const speechLengthSeries = useMemo((): Series[] => {
    if (!data) return [];

    const points: DataPoint[] = [];
    const metaMap = new Map(data.metadata.map((m) => [m.id, m]));

    for (const [speechId, extraction] of Object.entries(data.extractions)) {
      const meta = metaMap.get(speechId);
      if (!meta) continue;
      points.push({
        year: meta.year,
        value: estimateWordCount(extraction),
        label: `${meta.president} (${meta.year})`,
      });
    }

    points.sort((a, b) => a.year - b.year);
    return [
      { id: 'word-count', name: 'Estimated Word Count', data: points, color: '#d4a84b' },
    ];
  }, [data]);

  const themeDiversitySeries = useMemo((): Series[] => {
    if (!data) return [];

    const threshold = 0.1;
    const metaMap = new Map(data.metadata.map((m) => [m.id, m]));
    const points: DataPoint[] = [];

    for (const [speechId, scores] of Object.entries(data.scoreMatrix)) {
      const meta = metaMap.get(speechId);
      if (!meta) continue;

      // Count top-level themes above threshold (use score keys, not taxonomy)
      const topLevelKeys = Object.keys(scores).filter((k) => !k.includes('/'));
      const activeCount = topLevelKeys.filter(
        (themeId) => (scores[themeId] ?? 0) > threshold,
      ).length;

      points.push({
        year: meta.year,
        value: activeCount,
        label: `${meta.president} (${meta.year})`,
      });
    }

    points.sort((a, b) => a.year - b.year);
    return [
      {
        id: 'theme-diversity',
        name: 'Active Themes (score > 0.1)',
        data: points,
        color: '#2ec4b6',
      },
    ];
  }, [data]);

  const domesticIntlSeries = useMemo((): Series[] => {
    if (!data) return [];

    const metaMap = new Map(data.metadata.map((m) => [m.id, m]));
    const domesticPoints: DataPoint[] = [];
    const intlPoints: DataPoint[] = [];

    for (const [speechId, extraction] of Object.entries(data.extractions)) {
      const meta = metaMap.get(speechId);
      if (!meta || !extraction.domesticVsInternational) continue;

      const { domestic, international } = extraction.domesticVsInternational;
      domesticPoints.push({
        year: meta.year,
        value: domestic * 100,
        label: `${meta.president} (${meta.year})`,
      });
      intlPoints.push({
        year: meta.year,
        value: international * 100,
        label: `${meta.president} (${meta.year})`,
      });
    }

    domesticPoints.sort((a, b) => a.year - b.year);
    intlPoints.sort((a, b) => a.year - b.year);

    return [
      { id: 'domestic', name: 'Domestic', data: domesticPoints, color: '#5db87e' },
      { id: 'international', name: 'International', data: intlPoints, color: '#e07a5f' },
    ];
  }, [data]);

  const deliveryFormatSeries = useMemo((): Series[] => {
    if (!data) return [];

    // Group by decade and count spoken vs written
    const decades = new Map<number, { spoken: number; written: number }>();

    for (const speech of data.metadata) {
      const decade = Math.floor(speech.year / 10) * 10;
      const entry = decades.get(decade) ?? { spoken: 0, written: 0 };
      entry[speech.deliveryFormat]++;
      decades.set(decade, entry);
    }

    const spokenPoints: DataPoint[] = [];
    const writtenPoints: DataPoint[] = [];

    for (const [decade, counts] of Array.from(decades.entries()).sort(
      (a, b) => a[0] - b[0],
    )) {
      const total = counts.spoken + counts.written;
      spokenPoints.push({
        year: decade,
        value: (counts.spoken / total) * 100,
      });
      writtenPoints.push({
        year: decade,
        value: (counts.written / total) * 100,
      });
    }

    return [
      { id: 'spoken', name: 'Spoken', data: spokenPoints, color: '#7eb8da' },
      { id: 'written', name: 'Written', data: writtenPoints, color: '#9b72cf' },
    ];
  }, [data]);

  // -----------------------------------------------------------------------
  // Summary stats
  // -----------------------------------------------------------------------

  const summaryStats = useMemo(() => {
    if (!data) return null;

    const totalSpeeches = data.metadata.length;
    const yearRange = `${data.metadata[0]?.year ?? '?'}\u2013${data.metadata[data.metadata.length - 1]?.year ?? '?'}`;
    const presidents = new Set(data.metadata.map((m) => m.president)).size;
    const themes = data.taxonomy.themes.length;

    return { totalSpeeches, yearRange, presidents, themes };
  }, [data]);

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  if (loading) {
    return (
      <div className="stats-dashboard">
        <div className="stats-loading">
          <LoadingSpinner size={48} />
          <p>Loading statistics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="stats-dashboard">
        <div className="stats-error">
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="stats-dashboard">
      <div className="stats-header">
        <h1>Corpus Statistics</h1>
        <p>
          Aggregate metrics derived from {summaryStats?.totalSpeeches ?? 0}{' '}
          State of the Union addresses spanning{' '}
          {summaryStats?.yearRange ?? '1790\u20132026'}.
        </p>
      </div>

      {summaryStats && (
        <div className="stats-summary">
          <div className="stats-summary-card">
            <div className="stats-summary-value">
              {summaryStats.totalSpeeches}
            </div>
            <div className="stats-summary-label">Speeches</div>
          </div>
          <div className="stats-summary-card">
            <div className="stats-summary-value">
              {summaryStats.yearRange}
            </div>
            <div className="stats-summary-label">Year Range</div>
          </div>
          <div className="stats-summary-card">
            <div className="stats-summary-value">
              {summaryStats.presidents}
            </div>
            <div className="stats-summary-label">Presidents</div>
          </div>
          <div className="stats-summary-card">
            <div className="stats-summary-value">
              {summaryStats.themes}
            </div>
            <div className="stats-summary-label">Theme Categories</div>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <TimeSeriesChart
          title="Estimated Speech Length Over Time"
          series={speechLengthSeries}
          yLabel="words"
          unit="words"
          variant="area"
        />

        <TimeSeriesChart
          title="Theme Diversity Per Speech"
          series={themeDiversitySeries}
          yLabel="active themes"
          unit="themes"
          variant="line"
          formatValue={(v) => String(Math.round(v))}
        />

        <TimeSeriesChart
          title="Domestic vs. International Focus"
          series={domesticIntlSeries}
          yLabel="percentage"
          unit="%"
          variant="area"
          formatValue={(v) => `${Math.round(v)}%`}
        />

        <TimeSeriesChart
          title="Delivery Format by Decade"
          series={deliveryFormatSeries}
          yLabel="% of speeches"
          unit="%"
          variant="area"
          stacked
          formatValue={(v) => `${Math.round(v)}%`}
        />
      </div>
    </div>
  );
}

export default StatsPage;
