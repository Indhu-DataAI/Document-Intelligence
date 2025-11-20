import { useState } from 'react';
import './App.css';
import UploadDocument from './components/UploadDocument';
import ChatInterface from './components/ChatInterface';
import CompareDocuments from './components/CompareDocuments';
import DocumentSynthesizer from './components/DocumentSynthesizer';

function App() {
  const [activeTab, setActiveTab] = useState('upload');
  const [documents, setDocuments] = useState([]);

  const handleDocumentUploaded = (doc) => {
    setDocuments([...documents, doc]);
  };

  return (
    <div className="App">
      <header className="App-header">
        <div className="header-content">
          <div className="header-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14,2 14,8 20,8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10,9 9,9 8,9"/>
            </svg>
          </div>
          <div className="header-text">
            <h1>Document Intelligence Suite</h1>
            <p>AI-powered document analysis, summarization, synthesizer and comparison platform</p>
          </div>
        </div>
      </header>

      <nav className="navigation-tabs">
        <div className="tabs-container">
          <button 
            className={`tab-button ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            <div className="tab-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7,10 12,15 17,10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
            </div>
            <div className="tab-content">
              <span className="tab-title">Upload & Analyze</span>
              <span className="tab-subtitle">Process documents</span>
            </div>
          </button>
          
          <button 
            className={`tab-button ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            <div className="tab-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
              </svg>
            </div>
            <div className="tab-content">
              <span className="tab-title">AI Assistant</span>
              <span className="tab-subtitle">Ask questions</span>
            </div>
          </button>
          
          <button 
            className={`tab-button ${activeTab === 'compare' ? 'active' : ''}`}
            onClick={() => setActiveTab('compare')}
          >
            <div className="tab-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 12l2 2 4-4"/>
                <path d="M21 12c.552 0 1-.448 1-1V5c0-.552-.448-1-1-1H3c-.552 0-1 .448-1 1v6c0 .552.448 1 1 1h9l4-4-4-4H3"/>
              </svg>
            </div>
            <div className="tab-content">
              <span className="tab-title">Compare Versions</span>
              <span className="tab-subtitle">Analyze differences</span>
            </div>
          </button>
          
          <button 
            className={`tab-button ${activeTab === 'synthesize' ? 'active' : ''}`}
            onClick={() => setActiveTab('synthesize')}
          >
            <div className="tab-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
                <path d="M16 13H8M16 17H8M10 9H8"/>
              </svg>
            </div>
            <div className="tab-content">
              <span className="tab-title">Document Synthesizer</span>
              <span className="tab-subtitle">Consolidate reports</span>
            </div>
          </button>
        </div>
      </nav>

      <main className="main-content">
        {activeTab === 'upload' && (
          <UploadDocument onDocumentUploaded={handleDocumentUploaded} documents={documents} />
        )}
        {activeTab === 'chat' && (
          <ChatInterface documents={documents} />
        )}
        {activeTab === 'compare' && (
          <CompareDocuments documents={documents} />
        )}
        {activeTab === 'synthesize' && (
          <DocumentSynthesizer documents={documents} />
        )}
      </main>
    </div>
  );
}

export default App;
