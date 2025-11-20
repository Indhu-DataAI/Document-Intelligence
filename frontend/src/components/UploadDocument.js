import React, { useState } from 'react';
import axios from 'axios';
import './UploadDocument.css';

const UploadDocument = ({ onDocumentUploaded, documents }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setError(null);
    } else {
      setError('Please select a valid PDF file');
      setFile(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setLoading(true);
    setError(null);
    setSummary(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post('http://localhost:8000/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setSummary(response.data);
      onDocumentUploaded({
        id: response.data.document_id,
        filename: file.name,
        uploadTime: new Date().toISOString(),
      });
      
      setFile(null);
      // Reset file input
      document.getElementById('file-input').value = '';
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to upload document');
      console.error('Upload error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="upload-container">
      <div className="upload-section">
        <h2>Upload  Document</h2>
        <div className="file-input-wrapper">
          <input
            id="file-input"
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            disabled={loading}
          />
          {file && <p className="file-name">Selected: {file.name}</p>}
        </div>
        
        <button 
          onClick={handleUpload} 
          disabled={!file || loading}
          className="upload-btn"
        >
          {loading ? 'Processing...' : '📤 Upload & Analyze'}
        </button>

        {error && <div className="error-message">{error}</div>}
      </div>

      {summary && (
        <div className="summary-section">
          <h3>Document Summary</h3>
          <div className="summary-content">
            {summary.summary.split('\n').map((paragraph, index) => (
              paragraph.trim() && <p key={index}>{paragraph.trim()}</p>
            ))}
          </div>

          <h4>Key Requirements & Obligations</h4>
          <ul className="requirements-list">
            {summary.key_requirements.map((req, index) => (
              <li key={index}>{req}</li>
            ))}
          </ul>

          <h4>Important Deadlines & Dates</h4>
          <ul className="deadlines-list">
            {summary.deadlines.map((deadline, index) => (
              <li key={index}>{deadline}</li>
            ))}
          </ul>

          <p className="document-id">Document ID: {summary.document_id}</p>
        </div>
      )}

      {documents.length > 0 && (
        <div className="documents-list">
          <h3>📚 Uploaded Documents</h3>
          <ul>
            {documents.map((doc) => (
              <li key={doc.id}>
                <span className="doc-name">{doc.filename}</span>
                <span className="doc-id">ID: {doc.id}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default UploadDocument;
