import { useState } from 'react';
import axios from 'axios';
import './CompareDocuments.css';

const CompareDocuments = ({ documents }) => {
  const [doc1, setDoc1] = useState('');
  const [doc2, setDoc2] = useState('');
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleCompare = async () => {
    if (!doc1 || !doc2) {
      setError('Please select both documents to compare');
      return;
    }

    if (doc1 === doc2) {
      setError('Please select two different documents');
      return;
    }

    setLoading(true);
    setError(null);
    setComparison(null);

    try {
      const response = await axios.post('http://localhost:8000/compare', {
        doc1_id: doc1,
        doc2_id: doc2,
      });

      setComparison(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to compare documents');
      console.error('Comparison error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="compare-container">
      <div className="compare-header">
        <div className="header-content">
          <div className="header-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 12l2 2 4-4"/>
              <path d="M21 12c.552 0 1-.448 1-1V5c0-.552-.448-1-1-1H3c-.552 0-1 .448-1 1v6c0 .552.448 1 1 1h9l4-4-4-4H3"/>
            </svg>
          </div>
          <div className="header-text">
            <h1>Document Comparison</h1>
            <p>Analyze differences between document versions with AI-powered insights</p>
          </div>
        </div>
      </div>
      
      <div className="compare-workspace">
        <div className="document-selection-card">
          <div className="card-header">
            <h2>Select Documents to Compare</h2>
            <p>Choose two document versions to analyze their differences</p>
          </div>
          
          <div className="selection-grid">
            <div className="document-selector">
              <div className="selector-header">
                <div className="selector-icon baseline">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14,2 14,8 20,8"/>
                  </svg>
                </div>
                <div className="selector-label">
                  <span className="label-title">Baseline Document</span>
                  <span className="label-subtitle">Original version</span>
                </div>
              </div>
              <select
                value={doc1}
                onChange={(e) => setDoc1(e.target.value)}
                className="modern-select"
              >
                <option value="">Choose baseline document...</option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.filename}
                  </option>
                ))}
              </select>
            </div>

            <div className="comparison-connector">
              <div className="connector-line"></div>
              <div className="connector-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M7 17l10-10"/>
                  <path d="M17 17H7V7"/>
                </svg>
              </div>
            </div>

            <div className="document-selector">
              <div className="selector-header">
                <div className="selector-icon comparison">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14,2 14,8 20,8"/>
                    <circle cx="12" cy="15" r="3"/>
                  </svg>
                </div>
                <div className="selector-label">
                  <span className="label-title">Comparison Document</span>
                  <span className="label-subtitle">Updated version</span>
                </div>
              </div>
              <select
                value={doc2}
                onChange={(e) => setDoc2(e.target.value)}
                className="modern-select"
              >
                <option value="">Choose comparison document...</option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.filename}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="action-section">
            <button
              onClick={handleCompare}
              disabled={!doc1 || !doc2 || doc1 === doc2 || loading}
              className="compare-action-btn"
            >
              {loading ? (
                <>
                  <div className="loading-spinner"></div>
                  <span>Analyzing Documents...</span>
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 12l2 2 4-4"/>
                    <path d="M21 12c.552 0 1-.448 1-1V5c0-.552-.448-1-1-1H3c-.552 0-1 .448-1 1v6c0 .552.448 1 1 1h9l4-4-4-4H3"/>
                  </svg>
                  <span>Start Comparison Analysis</span>
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-error">
            <div className="alert-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
            </div>
            <div className="alert-content">
              <span className="alert-title">Analysis Error</span>
              <span className="alert-message">{error}</span>
            </div>
          </div>
        )}

        {comparison && (
          <div className="results-section">
            <div className="results-header">
              <h2>Comparison Results</h2>
              <div className="results-meta">
                <span className="analysis-badge">AI Analysis Complete</span>
              </div>
            </div>

            <div className="executive-summary-card">
              <div className="summary-header">
                <div className="summary-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-4"/>
                    <rect x="9" y="7" width="6" height="6"/>
                  </svg>
                </div>
                <h3>Executive Summary</h3>
              </div>
              <div className="summary-content">
                <p>{comparison.summary}</p>
              </div>
            </div>

            <div className="metrics-dashboard">
              <div className="metric-card added">
                <div className="metric-header">
                  <div className="metric-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19"/>
                      <line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                  </div>
                  <span className="metric-label">Additions</span>
                </div>
                <div className="metric-value">{comparison.added_sections.length}</div>
                <div className="metric-description">New content sections</div>
              </div>

              <div className="metric-card removed">
                <div className="metric-header">
                  <div className="metric-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                  </div>
                  <span className="metric-label">Removals</span>
                </div>
                <div className="metric-value">{comparison.removed_sections.length}</div>
                <div className="metric-description">Deleted content sections</div>
              </div>

              <div className="metric-card modified">
                <div className="metric-header">
                  <div className="metric-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="3"/>
                      <path d="M12 1v6m0 6v6"/>
                    </svg>
                  </div>
                  <span className="metric-label">Modifications</span>
                </div>
                <div className="metric-value">{comparison.modified_sections.length}</div>
                <div className="metric-description">Updated content sections</div>
              </div>
            </div>

            <div className="changes-analysis">
              <div className="change-category added">
                <div className="category-header">
                  <div className="category-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19"/>
                      <line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                  </div>
                  <h4>New Additions</h4>
                  <span className="category-count">{comparison.added_sections.length}</span>
                </div>
                <div className="category-content">
                  {comparison.added_sections.length > 0 ? (
                    <div className="change-items">
                      {comparison.added_sections.map((section, index) => (
                        <div key={index} className="change-item">
                          <div className="change-marker"></div>
                          <div className="change-content">{section}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      <span>No new additions found</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="change-category removed">
                <div className="category-header">
                  <div className="category-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                  </div>
                  <h4>Removals</h4>
                  <span className="category-count">{comparison.removed_sections.length}</span>
                </div>
                <div className="category-content">
                  {comparison.removed_sections.length > 0 ? (
                    <div className="change-items">
                      {comparison.removed_sections.map((section, index) => (
                        <div key={index} className="change-item">
                          <div className="change-marker"></div>
                          <div className="change-content">{section}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      <span>No content removed</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="change-category modified">
                <div className="category-header">
                  <div className="category-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="3"/>
                      <path d="M12 1v6m0 6v6"/>
                    </svg>
                  </div>
                  <h4>Modifications</h4>
                  <span className="category-count">{comparison.modified_sections.length}</span>
                </div>
                <div className="category-content">
                  {comparison.modified_sections.length > 0 ? (
                    <div className="change-items">
                      {comparison.modified_sections.map((section, index) => (
                        <div key={index} className="change-item">
                          <div className="change-marker"></div>
                          <div className="change-content">{section}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      <span>No modifications detected</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CompareDocuments;
