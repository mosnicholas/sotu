import '@/components/data/DataPage.css';

// ---------------------------------------------------------------------------
// Data file catalog — each entry describes a downloadable JSON file
// ---------------------------------------------------------------------------

interface DataFile {
  path: string;
  name: string;
  description: string;
}

const DATA_FILES: DataFile[] = [
  {
    path: '/data/metadata/speeches_metadata.json',
    name: 'speeches_metadata.json',
    description:
      'Metadata for all 246 speeches: president, date, year, congress number, delivery format, title.',
  },
  {
    path: '/data/taxonomy/themes.json',
    name: 'themes.json',
    description:
      'Hierarchical theme taxonomy with 20 top-level categories and ~80 sub-themes, each with descriptions.',
  },
  {
    path: '/data/scores/speech_theme_matrix.json',
    name: 'speech_theme_matrix.json',
    description:
      'Relevance scores (0-1) for each speech-theme pair. Outer key is speech ID, inner keys are theme IDs.',
  },
];

// ---------------------------------------------------------------------------
// Pipeline steps
// ---------------------------------------------------------------------------

interface PipelineStep {
  number: number;
  title: string;
  description: string;
}

const PIPELINE_STEPS: PipelineStep[] = [
  {
    number: 1,
    title: 'Theme Extraction',
    description:
      'Each speech is analyzed independently to extract topics, entities, key passages, rhetorical structure, domestic vs. international focus, and geographic references.',
  },
  {
    number: 2,
    title: 'Taxonomy Generation',
    description:
      'Per-speech topics are synthesized into a unified hierarchical taxonomy of ~20 top-level themes and ~80 sub-themes that span the full corpus.',
  },
  {
    number: 3,
    title: 'Relevance Scoring',
    description:
      'Every speech is scored against the full theme taxonomy, producing a matrix of relevance scores (0-1) that enables cross-speech comparison.',
  },
  {
    number: 4,
    title: 'Entity Resolution',
    description:
      'Named entities (people, nations, institutions, legislation) are normalized, de-duplicated, and linked across speeches to build a canonical entity registry.',
  },
  {
    number: 5,
    title: 'Relationship Mapping',
    description:
      'Theme correlations and entity co-occurrence networks are computed to reveal structural relationships across the full 236-year corpus.',
  },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function DataPage() {
  return (
    <div className="data-page">
      {/* Header */}
      <div className="data-header">
        <h1>Open Data</h1>
        <p>
          The SOTU Explorer dataset is freely available for download, analysis,
          and remixing. Every data file produced by our extraction pipeline is
          documented below.
        </p>
      </div>

      {/* Download Section */}
      <section className="data-section">
        <h2>Download</h2>
        <p>
          All data files are served as static JSON. Click any filename to
          download directly, or use the paths for programmatic access.
        </p>
        <table className="data-downloads">
          <thead>
            <tr>
              <th>File</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {DATA_FILES.map((file) => (
              <tr key={file.path}>
                <td>
                  <a href={file.path} download>
                    {file.name}
                  </a>
                </td>
                <td>{file.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Individual speech extractions are available at{' '}
          <code>/data/speeches/extractions/[speech-id].json</code> for each of
          the analyzed speeches. Raw text files are at{' '}
          <code>/data/speeches/raw_texts/[speech-id].txt</code>.
        </p>
      </section>

      {/* Methodology Section */}
      <section className="data-section">
        <h2>Methodology</h2>
        <p>
          The dataset is produced by a five-pass AI extraction pipeline. Each
          pass builds on the output of previous passes to create progressively
          richer structured data from raw speech texts.
        </p>
        <div className="data-pipeline-steps">
          {PIPELINE_STEPS.map((step) => (
            <div key={step.number} className="data-pipeline-step">
              <div className="data-pipeline-step-number">{step.number}</div>
              <div className="data-pipeline-step-content">
                <h4>{step.title}</h4>
                <p>{step.description}</p>
              </div>
            </div>
          ))}
        </div>
        <p>
          Each pass uses carefully designed prompts and validation logic to
          ensure consistency across the corpus. Outputs are validated against
          TypeScript schemas and spot-checked against historical records.
        </p>
      </section>

      {/* Data Formats Section */}
      <section className="data-section">
        <h2>Data Formats</h2>

        <h3>Speech Metadata</h3>
        <p>
          Each speech entry contains identification, dating, and delivery
          information.
        </p>
        <pre>
          <code>{`{
  "id": "1913-woodrow-wilson",
  "president": "Woodrow Wilson",
  "date": "1913-12-02",
  "year": 1913,
  "congressNumber": 63,
  "deliveryFormat": "spoken",
  "title": "First Annual Address to Congress"
}`}</code>
        </pre>

        <h3>Theme Taxonomy</h3>
        <p>
          A tree of themes, each with an ID, name, description, and optional
          children.
        </p>
        <pre>
          <code>{`{
  "themes": [
    {
      "id": "national-defense",
      "name": "National Defense and Military Affairs",
      "description": "The organization, funding, ...",
      "children": [
        {
          "id": "national-defense/military-readiness",
          "name": "Military Readiness and Force Structure",
          "description": "...",
          "parentId": "national-defense",
          "children": []
        }
      ]
    }
  ]
}`}</code>
        </pre>

        <h3>Speech-Theme Score Matrix</h3>
        <p>
          A nested object mapping speech IDs to theme IDs to relevance scores
          (0-1).
        </p>
        <pre>
          <code>{`{
  "1790-george-washington": {
    "national-defense": 0.18,
    "national-defense/military-readiness": 0.85,
    "foreign-policy": 0.08,
    ...
  }
}`}</code>
        </pre>

        <h3>Speech Extraction</h3>
        <p>
          Per-speech analysis including summary, topics, entities, key passages,
          rhetorical arc, commitments, and domestic vs. international focus.
        </p>
        <pre>
          <code>{`{
  "speechId": "1913-woodrow-wilson",
  "summary": "Wilson's First Annual Message...",
  "topics": [{ "name": "Banking Reform", "relevance": 0.18 }],
  "entities": [{ "name": "Congress", "type": "institution", "mentions": 12 }],
  "domesticVsInternational": { "domestic": 0.75, "international": 0.25 },
  "keyPassages": [...],
  "rhetoricalArc": [...],
  "commitments": [...],
  "problemsIdentified": [...]
}`}</code>
        </pre>
      </section>

      {/* Suggested Analyses Section */}
      <section className="data-section">
        <h2>Suggested Analyses</h2>
        <p>
          The dataset opens up many research directions. Here are some starting
          points:
        </p>
        <ul className="data-list">
          <li>
            <strong>Thematic evolution:</strong> Track how attention to specific
            themes (e.g., national defense, civil rights, immigration) rises and
            falls across historical periods.
          </li>
          <li>
            <strong>Domestic vs. international focus:</strong> Analyze how the
            balance of domestic and international attention shifts during
            wartime, peacetime, and economic crises.
          </li>
          <li>
            <strong>Presidential rhetoric patterns:</strong> Compare rhetorical
            arc shapes across presidents to identify distinct communication
            styles.
          </li>
          <li>
            <strong>Entity network analysis:</strong> Build co-occurrence
            networks of nations, institutions, and people mentioned together to
            map geopolitical relationships over time.
          </li>
          <li>
            <strong>Theme correlation clustering:</strong> Use the theme
            correlation matrix to identify clusters of themes that consistently
            co-occur or diverge.
          </li>
          <li>
            <strong>Commitment tracking:</strong> Compare presidential
            commitments against subsequent policy outcomes using external
            datasets.
          </li>
        </ul>

        <h3>Compatible Tools</h3>
        <ul className="data-list">
          <li>
            <strong>Python:</strong> pandas, matplotlib, networkx, scikit-learn
          </li>
          <li>
            <strong>R:</strong> tidyverse, ggplot2, igraph
          </li>
          <li>
            <strong>JavaScript:</strong> D3.js, Observable, Vega-Lite
          </li>
          <li>
            <strong>General:</strong> Jupyter Notebooks, R Markdown, any tool
            that reads JSON
          </li>
        </ul>
      </section>

      {/* License Section */}
      <section className="data-section">
        <h2>License</h2>
        <div className="data-license">
          <h3>Creative Commons Attribution 4.0 International (CC BY 4.0)</h3>
          <p>
            You are free to share, copy, redistribute, adapt, remix, transform,
            and build upon this dataset for any purpose, including commercial
            use, provided you give appropriate attribution.
          </p>
          <p>
            The underlying speech texts are in the public domain as works of the
            United States government. The structured extractions, taxonomy,
            scores, and entity data produced by this project are released under
            CC BY 4.0.
          </p>
          <div className="data-citation">
            SOTU Explorer Dataset (2026). State of the Union addresses,
            1790-2026: structured extractions, theme taxonomy, and relevance
            scores. Available at https://sotu-explorer.com/data
          </div>
        </div>
      </section>
    </div>
  );
}

export default DataPage;
