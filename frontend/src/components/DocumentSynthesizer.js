import React, { useState } from 'react';
import axios from 'axios';
import './DocumentSynthesizer.css';

const DocumentSynthesizer = ({ documents }) => {
  const [selectedDocs, setSelectedDocs] = useState([]);
  const [synthesisType, setSynthesisType] = useState('comprehensive');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleDocSelection = (docId) => {
    setSelectedDocs(prev => 
      prev.includes(docId) 
        ? prev.filter(id => id !== docId)
        : [...prev, docId]
    );
  };

  const handleSynthesize = async () => {
    if (selectedDocs.length < 2) {
      setError('Please select at least 2 documents to synthesize');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.post('http://localhost:8000/synthesize', {
        document_ids: selectedDocs,
        synthesis_type: synthesisType,
      });

      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to synthesize documents');
      console.error('Synthesis error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (result) {
      window.open(`http://localhost:8000${result.download_url}`, '_blank');
    }
  };

  return (
    <div className="synthesizer-container">
      <h2>Document Synthesizer</h2>
      <p className="description">
        Consolidate multiple documents into a unified report with AI-powered analysis
      </p>

      <div className="synthesis-options">
        <div className="option-group">
          <label>Synthesis Type:</label>
          <select 
            value={synthesisType} 
            onChange={(e) => setSynthesisType(e.target.value)}
            className="synthesis-selector"
          >
            <option value="comprehensive">Comprehensive Report</option>
            <option value="summary">Executive Summary</option>
            <option value="comparison">Comparative Analysis</option>
          </select>
        </div>
      </div>

      <div className="document-selection">
        <h3>Select Documents to Synthesize</h3>
        {documents.length === 0 ? (
          <p className="no-documents">No documents available. Please upload documents first.</p>
        ) : (
          <div className="document-grid">
            {documents.map((doc) => (
              <div 
                key={doc.id} 
                className={`document-card ${selectedDocs.includes(doc.id) ? 'selected' : ''}`}
                onClick={() => handleDocSelection(doc.id)}
              >
                <div className="document-info">
                  <span className="document-name">{doc.filename}</span>
                  <span className="document-id">ID: {doc.id}</span>
                </div>
                <div className="selection-indicator">
                  {selectedDocs.includes(doc.id) ? '✓' : '○'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="selected-summary">
        <p>{selectedDocs.length} document(s) selected</p>
      </div>

      <button
        onClick={handleSynthesize}
        disabled={selectedDocs.length < 2 || loading}
        className="synthesize-btn"
      >
        {loading ? 'Generating Report...' : 'Generate Synthesis Report'}
      </button>

      {error && <div className="error-message">{error}</div>}

      {result && (
        <div className="synthesis-result">
          <div className="result-header">
            <h3>Synthesis Complete</h3>
            <p>Report generated successfully!</p>
          </div>
          
          <div className="result-details">
            <div className="detail-item">
              <span className="label">Report Type:</span>
              <span className="value">{synthesisType}</span>
            </div>
            <div className="detail-item">
              <span className="label">Documents Analyzed:</span>
              <span className="value">{selectedDocs.length}</span>
            </div>
            <div className="detail-item">
              <span className="label">Filename:</span>
              <span className="value">{result.filename}</span>
            </div>
          </div>

          <button onClick={handleDownload} className="download-btn">
            Download Report
          </button>
        </div>
      )}
    </div>
  );
};

export default DocumentSynthesizer;