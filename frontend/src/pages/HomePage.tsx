import { useState, useCallback } from 'react';
import type { Dataset } from '@/types/data';
import { LoadingSequence } from '@/components/loading/LoadingSequence';

function HomePage() {
  const [loading, setLoading] = useState(true);
  const [dataset, setDataset] = useState<Dataset | null>(null);

  const handleLoadingComplete = useCallback((ds: Dataset | null) => {
    setDataset(ds);
    setLoading(false);
  }, []);

  return (
    <div className="page page--home">
      {loading && <LoadingSequence onComplete={handleLoadingComplete} />}

      {!loading && (
        <div className="home-content">
          <h1>State of the Union Explorer</h1>
          <p>
            {dataset
              ? `${dataset.metadata.length} speeches loaded and ready to explore.`
              : 'Welcome to the SOTU Explorer.'}
          </p>
        </div>
      )}
    </div>
  );
}

export default HomePage;
