import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, FileText, MessageSquare, RefreshCw } from 'lucide-react';
import { documentsApi } from '../services/api';

function DocumentViewPage() {
  const { id } = useParams();
  const [document, setDocument] = useState(null);
  const [chunks, setChunks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedChunk, setSelectedChunk] = useState(null);

  useEffect(() => {
    loadDocument();
  }, [id]);

  const loadDocument = async () => {
    try {
      setLoading(true);
      const [docRes, chunksRes] = await Promise.all([
        documentsApi.getById(id),
        documentsApi.getChunks(id),
      ]);
      setDocument(docRes.data);
      setChunks(chunksRes.data);
      if (chunksRes.data.length > 0) {
        setSelectedChunk(chunksRes.data[0]);
      }
    } catch (err) {
      setError('Erreur lors du chargement du document');
    } finally {
      setLoading(false);
    }
  };

  const getQuestionTypeLabel = (type) => {
    switch (type) {
      case 'comprehension':
        return 'Compréhension';
      case 'evaluation':
        return 'Évaluation';
      case 'verification':
        return 'Vérification';
      default:
        return type;
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy':
        return '#22c55e';
      case 'medium':
        return '#f59e0b';
      case 'hard':
        return '#ef4444';
      default:
        return '#64748b';
    }
  };

  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner" />
        <p style={{ marginTop: '1rem' }}>Chargement du document...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="empty-state">
          <p style={{ color: 'var(--error)' }}>{error}</p>
          <Link to="/teacher/documents" className="btn btn-secondary" style={{ marginTop: '1rem' }}>
            Retour aux documents
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <Link to="/teacher/documents" className="btn btn-secondary">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="page-title">{document?.original_filename}</h1>
          <p className="page-subtitle">
            {document?.page_count} pages • {chunks.length} sections analysées
          </p>
        </div>
        <Link
          to={`/teacher/chat?doc=${id}`}
          className="btn btn-primary"
          style={{ marginLeft: 'auto' }}
        >
          <MessageSquare size={16} />
          Interroger ce document
        </Link>
      </div>

      {document?.status === 'processing' && (
        <div
          className="card"
          style={{
            background: '#fef3c7',
            border: '1px solid #f59e0b',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <RefreshCw size={20} className="loading-spinner" style={{ color: '#92400e' }} />
          <div>
            <strong>Analyse en cours...</strong>
            <p style={{ fontSize: '0.875rem', color: '#92400e' }}>
              Les questions sont en cours de génération. Cette page se mettra à jour automatiquement.
            </p>
          </div>
        </div>
      )}

      {chunks.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <FileText size={48} className="empty-state-icon" />
            <p>Aucune section analysée pour ce document</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '1.5rem' }}>
          {/* Liste des sections */}
          <div style={{ width: '300px', flexShrink: 0 }}>
            <div className="card" style={{ padding: '0.5rem' }}>
              <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}>
                <strong>Sections du document</strong>
              </div>
              <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                {chunks.map((chunk, index) => (
                  <div
                    key={chunk.id}
                    onClick={() => setSelectedChunk(chunk)}
                    style={{
                      padding: '0.75rem',
                      cursor: 'pointer',
                      borderBottom: '1px solid var(--border)',
                      background: selectedChunk?.id === chunk.id ? 'var(--background)' : 'transparent',
                    }}
                  >
                    <div style={{ fontWeight: 500, fontSize: '0.875rem' }}>
                      Section {index + 1}
                      {chunk.page_start && (
                        <span style={{ color: 'var(--text-light)', fontWeight: 400 }}>
                          {' '}
                          (p.{chunk.page_start}
                          {chunk.page_end !== chunk.page_start && `-${chunk.page_end}`})
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: 'var(--text-light)',
                        marginTop: '0.25rem',
                      }}
                    >
                      {chunk.questions?.length || 0} questions
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Détail de la section */}
          {selectedChunk && (
            <div style={{ flex: 1 }}>
              <div className="question-panel">
                {/* Texte source */}
                <div className="chunk-card">
                  <div className="chunk-header">
                    Extrait du rapport
                    {selectedChunk.page_start && (
                      <span style={{ float: 'right', fontWeight: 400 }}>
                        Page {selectedChunk.page_start}
                        {selectedChunk.page_end !== selectedChunk.page_start &&
                          `-${selectedChunk.page_end}`}
                      </span>
                    )}
                  </div>
                  <div className="chunk-content">{selectedChunk.content}</div>
                </div>

                {/* Questions générées */}
                <div className="chunk-card">
                  <div className="chunk-header">
                    Questions générées ({selectedChunk.questions?.length || 0})
                  </div>
                  <div className="questions-list">
                    {selectedChunk.questions?.length > 0 ? (
                      selectedChunk.questions.map((question) => (
                        <div key={question.id} className="question-item">
                          <div className="question-type">
                            <span
                              style={{
                                display: 'inline-block',
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                backgroundColor: getDifficultyColor(question.difficulty),
                                marginRight: '0.5rem',
                              }}
                            />
                            {getQuestionTypeLabel(question.question_type)}
                          </div>
                          <div style={{ fontWeight: 500 }}>{question.content}</div>
                        </div>
                      ))
                    ) : (
                      <div className="empty-state" style={{ padding: '2rem' }}>
                        <p>Aucune question pour cette section</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DocumentViewPage;
