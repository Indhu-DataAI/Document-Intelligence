import React, { useState } from 'react';
import axios from 'axios';
import './ChatInterface.css';

const ChatInterface = ({ documents }) => {
  const [selectedDoc, setSelectedDoc] = useState('');
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSendQuestion = async () => {
    if (!selectedDoc) {
      setError('Please select a document first');
      return;
    }

    if (!question.trim()) {
      setError('Please enter a question');
      return;
    }

    setLoading(true);
    setError(null);

    // Add user question to chat
    const userMessage = { type: 'user', text: question };
    setChatHistory([...chatHistory, userMessage]);

    try {
      const response = await axios.post('http://localhost:8000/chat', {
        document_id: selectedDoc,
        question: question,
      });

      // Add assistant response to chat
      const assistantMessage = {
        type: 'assistant',
        text: response.data.answer,
        sources: response.data.sources,
      };

      setChatHistory([...chatHistory, userMessage, assistantMessage]);
      setQuestion('');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to get answer');
      console.error('Chat error:', err);
      // Remove the user message if request failed
      setChatHistory(chatHistory);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendQuestion();
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <h2>💬 Ask Questions About Your Document</h2>
        <select
          value={selectedDoc}
          onChange={(e) => setSelectedDoc(e.target.value)}
          className="doc-selector"
        >
          <option value="">Select a document...</option>
          {documents.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {doc.filename} ({doc.id})
            </option>
          ))}
        </select>
      </div>

      <div className="chat-messages">
        {chatHistory.length === 0 ? (
          <div className="empty-state">
            <p>💡 Select a document and ask questions about it</p>
            <p className="suggestion">Try asking about:</p>
            <ul>
              <li>Key requirements and obligations</li>
              <li>Deadlines and compliance dates</li>
              <li>Specific sections or clauses</li>
              <li>Changes from previous versions</li>
            </ul>
          </div>
        ) : (
          chatHistory.map((message, index) => (
            <div key={index} className={`message ${message.type}`}>
              <div className="message-content">
                <strong>{message.type === 'user' ? '👤 You' : '🤖 Assistant'}:</strong>
                <p>{message.text}</p>
                {message.sources && message.sources.length > 0 && (
                  <div className="sources">
                    <details>
                      <summary>📄 Sources</summary>
                      <ul>
                        {message.sources.map((source, idx) => (
                          <li key={idx}>{source}</li>
                        ))}
                      </ul>
                    </details>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="message assistant loading">
            <div className="message-content">
              <strong>🤖 Assistant:</strong>
              <p>Thinking...</p>
            </div>
          </div>
        )}
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="chat-input-container">
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask a question about the document..."
          disabled={loading || !selectedDoc}
          rows="3"
        />
        <button
          onClick={handleSendQuestion}
          disabled={loading || !selectedDoc || !question.trim()}
          className="send-btn"
        >
          {loading ? '⏳' : '📤'} Send
        </button>
      </div>
    </div>
  );
};

export default ChatInterface;
