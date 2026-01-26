import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Send, MessageCircle, Loader, AlertCircle, User, Bot, Lightbulb, Trash2
} from 'lucide-react';
import { chatApi, documentsApi } from '../services/api';
import ReactMarkdown from 'react-markdown';

function SEBPage() {
  const { docId } = useParams();
  const [document, setDocument] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [quickQuestions, setQuickQuestions] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Clé localStorage pour ce document
  const storageKey = `seb-chat-${docId}`;

  useEffect(() => {
    loadInitialData();
  }, [docId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Sauvegarder les messages dans localStorage quand ils changent
  useEffect(() => {
    if (messages.length > 1) {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    }
  }, [messages, storageKey]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadInitialData = async () => {
    try {
      setLoading(true);

      const [docResponse, welcomeResponse] = await Promise.all([
        documentsApi.getById(docId),
        chatApi.sebWelcome()
      ]);

      setDocument(docResponse.data);
      setQuickQuestions(welcomeResponse.data.quick_questions || []);

      // Charger les messages depuis localStorage ou utiliser le message d'accueil
      const savedMessages = localStorage.getItem(storageKey);
      if (savedMessages) {
        try {
          const parsed = JSON.parse(savedMessages);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
          } else {
            setMessages([{
              role: 'assistant',
              content: welcomeResponse.data.welcome_message
            }]);
          }
        } catch {
          setMessages([{
            role: 'assistant',
            content: welcomeResponse.data.welcome_message
          }]);
        }
      } else {
        setMessages([{
          role: 'assistant',
          content: welcomeResponse.data.welcome_message
        }]);
      }

    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const clearConversation = () => {
    localStorage.removeItem(storageKey);
    chatApi.sebWelcome().then(response => {
      setMessages([{
        role: 'assistant',
        content: response.data.welcome_message
      }]);
    });
  };

  const sendMessage = async (messageText) => {
    if (!messageText.trim() || sending) return;

    const userMessage = { role: 'user', content: messageText.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setSending(true);

    try {
      const response = await chatApi.sebChat(docId, messageText, messages);

      const assistantMessage = {
        role: 'assistant',
        content: response.data.response,
        sources: response.data.sources
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      const errorMessage = {
        role: 'assistant',
        content: "Désolé, j'ai rencontré une erreur. Peux-tu reformuler ta question ?",
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleQuickQuestion = (question) => {
    sendMessage(question);
  };

  if (loading) {
    return (
      <div className="empty-state">
        <Loader size={40} className="loading-spinner" />
        <p style={{ marginTop: '1rem' }}>Chargement de SEB...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <AlertCircle size={48} style={{ color: '#ef4444' }} />
        <p style={{ marginTop: '1rem', color: '#ef4444' }}>{error}</p>
        <Link to="/training" className="btn btn-secondary" style={{ marginTop: '1rem' }}>
          Retour à mes rapports
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 2rem)' }}>
      {/* Header */}
      <div className="page-header" style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Link to={`/dashboard/${docId}`} className="btn btn-secondary">
              Tableau de bord
            </Link>
            <div>
              <h1 className="page-title">
                <MessageCircle size={28} style={{ marginRight: '0.5rem', verticalAlign: 'middle', color: 'var(--primary)' }} />
                SEB - Assistant Soutenance
              </h1>
              <p className="page-subtitle">{document?.original_filename}</p>
            </div>
          </div>
          {messages.length > 1 && (
            <button
              className="btn btn-secondary"
              onClick={clearConversation}
              title="Nouvelle conversation"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Trash2 size={16} />
              Effacer
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="card" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        marginBottom: '1rem'
      }}>
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          {messages.map((message, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                gap: '0.75rem',
                alignItems: 'flex-start',
                flexDirection: message.role === 'user' ? 'row-reverse' : 'row'
              }}
            >
              {/* Avatar */}
              <div style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: message.role === 'user' ? 'var(--primary)' : '#22c55e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {message.role === 'user' ? (
                  <User size={18} style={{ color: 'white' }} />
                ) : (
                  <Bot size={18} style={{ color: 'white' }} />
                )}
              </div>

              {/* Message content */}
              <div style={{
                maxWidth: '70%',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius)',
                background: message.role === 'user' ? 'var(--primary)' : 'var(--background)',
                color: message.role === 'user' ? 'white' : 'inherit',
                border: message.role === 'assistant' ? '1px solid var(--border)' : 'none'
              }}>
                {message.role === 'assistant' ? (
                  <div className="markdown-content" style={{ fontSize: '0.9375rem', lineHeight: 1.6 }}>
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.9375rem' }}>{message.content}</p>
                )}

                {/* Sources */}
                {message.sources && message.sources.length > 0 && (
                  <div style={{
                    marginTop: '0.5rem',
                    paddingTop: '0.5rem',
                    borderTop: '1px solid var(--border)',
                    fontSize: '0.75rem',
                    color: 'var(--text-light)'
                  }}>
                    Sources: {message.sources.map(s => `p.${s.page}`).join(', ')}
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Loading indicator */}
          {sending && (
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <div style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: '#22c55e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Bot size={18} style={{ color: 'white' }} />
              </div>
              <div style={{
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius)',
                background: 'var(--background)',
                border: '1px solid var(--border)'
              }}>
                <Loader size={16} className="loading-spinner" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick questions */}
        {messages.length <= 1 && quickQuestions.length > 0 && (
          <div style={{
            padding: '1rem',
            borderTop: '1px solid var(--border)',
            background: 'var(--background)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '0.75rem',
              color: 'var(--text-light)',
              fontSize: '0.875rem'
            }}>
              <Lightbulb size={16} />
              Questions suggérées
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {quickQuestions.slice(0, 4).map((question, index) => (
                <button
                  key={index}
                  onClick={() => handleQuickQuestion(question)}
                  disabled={sending}
                  style={{
                    padding: '0.5rem 0.75rem',
                    background: 'white',
                    border: '1px solid var(--border)',
                    borderRadius: '999px',
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.borderColor = 'var(--primary)';
                    e.target.style.color = 'var(--primary)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.borderColor = 'var(--border)';
                    e.target.style.color = 'inherit';
                  }}
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSubmit} style={{
          padding: '1rem',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          gap: '0.75rem'
        }}>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pose ta question à SEB..."
            disabled={sending}
            style={{
              flex: 1,
              padding: '0.75rem 1rem',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              fontSize: '0.9375rem',
              outline: 'none'
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="btn btn-primary"
            style={{ padding: '0.75rem 1.5rem' }}
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}

export default SEBPage;
