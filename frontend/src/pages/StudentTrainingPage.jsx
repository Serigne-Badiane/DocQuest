import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FileText, ChevronRight, ChevronLeft, Eye, EyeOff, Upload, Trash2, BarChart3 } from 'lucide-react';
import { documentsApi, questionsApi } from '../services/api';

function StudentTrainingPage() {
  const { docId } = useParams();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDocuments();
  }, []);

  useEffect(() => {
    if (docId && documents.length > 0) {
      const doc = documents.find(d => d.id === parseInt(docId));
      if (doc) {
        selectDocument(doc);
      }
    }
  }, [docId, documents]);

  const loadDocuments = async () => {
    try {
      const response = await documentsApi.getAll();
      const completedDocs = response.data.filter((d) => d.status === 'completed');
      setDocuments(completedDocs);
    } catch (err) {
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  };

  const selectDocument = async (doc) => {
    setSelectedDoc(doc);
    setCurrentIndex(0);
    setShowHint(false);

    try {
      const response = await questionsApi.getByDocument(doc.id);
      setQuestions(response.data);
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const handleDeleteDocument = async (docToDelete) => {
    if (!window.confirm(`Supprimer "${docToDelete.original_filename}" ?`)) return;

    try {
      await documentsApi.delete(docToDelete.id);
      setDocuments(documents.filter(d => d.id !== docToDelete.id));
      if (selectedDoc?.id === docToDelete.id) {
        setSelectedDoc(null);
        setQuestions([]);
      }
    } catch (err) {
      console.error('Erreur suppression:', err);
    }
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowHint(false);
    }
  };

  const prevQuestion = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setShowHint(false);
    }
  };

  const currentQuestion = questions[currentIndex];

  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner" />
        <p style={{ marginTop: '1rem' }}>Chargement...</p>
      </div>
    );
  }

  // Sélection du document
  if (!selectedDoc) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Mes rapports</h1>
          <p className="page-subtitle">
            Sélectionnez un rapport pour vous entrainer ou importez-en un nouveau.
          </p>
        </div>

        <Link to="/upload" className="btn btn-primary" style={{ marginBottom: '1.5rem' }}>
          <Upload size={18} />
          Importer mon rapport
        </Link>

        {documents.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <FileText size={48} className="empty-state-icon" />
              <p>Aucun rapport importé</p>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-light)', marginTop: '0.5rem' }}>
                Importez votre rapport de stage pour commencer l'entrainement.
              </p>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="card"
                style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }} onClick={() => selectDocument(doc)}>
                  <div className="document-icon">
                    <FileText size={24} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{doc.original_filename}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
                      {doc.page_count} pages • {doc.chunk_count || 0} sections
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                  <Link
                    to={`/dashboard/${doc.id}`}
                    className="btn btn-secondary"
                    title="Tableau de bord"
                  >
                    <BarChart3 size={16} />
                  </Link>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={() => selectDocument(doc)}
                  >
                    S'entrainer
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={(e) => { e.stopPropagation(); handleDeleteDocument(doc); }}
                    title="Supprimer"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Mode entrainement
  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button className="btn btn-secondary" onClick={() => { setSelectedDoc(null); navigate('/training'); }}>
          Mes rapports
        </button>
        <div>
          <h1 className="page-title">Entrainement</h1>
          <p className="page-subtitle">{selectedDoc.original_filename}</p>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <p>Aucune question disponible pour ce document</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-light)', marginTop: '0.5rem' }}>
              Le traitement du document est peut-être en cours ou a échoué.
            </p>
          </div>
        </div>
      ) : (
        <div>
          {/* Progress */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span>Progression</span>
              <span>{currentIndex + 1} / {questions.length}</span>
            </div>
            <div style={{ height: '8px', background: 'var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{
                width: `${((currentIndex + 1) / questions.length) * 100}%`,
                height: '100%',
                background: '#22c55e',
                transition: 'width 0.3s',
              }} />
            </div>
          </div>

          {/* Question */}
          <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-light)', marginBottom: '1rem' }}>
              Question {currentIndex + 1}
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 500, lineHeight: 1.4, marginBottom: '2rem' }}>
              {currentQuestion.content}
            </div>

            {/* Hint */}
            {currentQuestion.chunk_content && (
              <div style={{ marginBottom: '2rem' }}>
                <button className="btn btn-secondary" onClick={() => setShowHint(!showHint)}>
                  {showHint ? <EyeOff size={16} /> : <Eye size={16} />}
                  {showHint ? 'Masquer l\'indice' : 'Voir l\'indice'}
                </button>
                {showHint && (
                  <div style={{
                    marginTop: '1rem', padding: '1rem', background: 'var(--background)',
                    borderRadius: 'var(--radius)', textAlign: 'left', fontSize: '0.875rem', color: 'var(--text-light)',
                  }}>
                    <strong>Extrait du rapport :</strong>
                    <p style={{ marginTop: '0.5rem' }}>{currentQuestion.chunk_content.substring(0, 300)}...</p>
                  </div>
                )}
              </div>
            )}

            {/* Navigation */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
              <button className="btn btn-secondary" onClick={prevQuestion} disabled={currentIndex === 0}>
                <ChevronLeft size={20} /> Précédent
              </button>
              <button className="btn btn-primary" onClick={nextQuestion} disabled={currentIndex === questions.length - 1}>
                Suivant <ChevronRight size={20} />
              </button>
            </div>
          </div>

          {/* Tips */}
          <div className="card" style={{ marginTop: '1.5rem', background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
            <strong style={{ color: '#166534' }}>Conseil</strong>
            <p style={{ fontSize: '0.875rem', marginTop: '0.5rem', color: 'var(--text-light)' }}>
              Répondez à voix haute comme si vous étiez en soutenance. Chronométrez-vous pour des réponses de 1-2 minutes maximum.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentTrainingPage;
