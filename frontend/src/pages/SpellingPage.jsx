import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, Check, X, AlertTriangle,
  Loader, SpellCheck, AlertCircle, RefreshCw
} from 'lucide-react';
import { spellingApi, documentsApi } from '../services/api';

function SpellingPage() {
  const { docId } = useParams();
  const [document, setDocument] = useState(null);
  const [errors, setErrors] = useState([]);
  const [byType, setByType] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ignoredErrors, setIgnoredErrors] = useState(new Set());
  const [fixedErrors, setFixedErrors] = useState(new Set());

  const cacheKey = `spelling-cache-${docId}`;
  const stateKey = `spelling-state-${docId}`;

  // Charger l'état sauvegardé (erreurs ignorées/corrigées)
  useEffect(() => {
    const savedState = localStorage.getItem(stateKey);
    if (savedState) {
      try {
        const { ignored, fixed, index } = JSON.parse(savedState);
        setIgnoredErrors(new Set(ignored || []));
        setFixedErrors(new Set(fixed || []));
        setCurrentIndex(index || 0);
      } catch {
        // Ignorer les erreurs de parsing
      }
    }
  }, [stateKey]);

  // Sauvegarder l'état quand il change
  useEffect(() => {
    if (errors.length > 0) {
      localStorage.setItem(stateKey, JSON.stringify({
        ignored: Array.from(ignoredErrors),
        fixed: Array.from(fixedErrors),
        index: currentIndex
      }));
    }
  }, [ignoredErrors, fixedErrors, currentIndex, errors.length, stateKey]);

  useEffect(() => {
    loadData();
  }, [docId]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Vérifier le cache d'abord
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        try {
          const { data, timestamp } = JSON.parse(cached);
          // Cache valide pendant 1 heure
          if (Date.now() - timestamp < 60 * 60 * 1000) {
            const docResponse = await documentsApi.getById(docId);
            setDocument(docResponse.data);
            setErrors(data.errors || []);
            setByType(data.by_type || {});
            setLoading(false);
            return;
          }
        } catch {
          // Cache invalide, continuer avec l'appel API
        }
      }

      const [docResponse, spellingResponse] = await Promise.all([
        documentsApi.getById(docId),
        spellingApi.check(docId)
      ]);
      setDocument(docResponse.data);
      setErrors(spellingResponse.data.errors || []);
      setByType(spellingResponse.data.by_type || {});

      // Sauvegarder en cache
      localStorage.setItem(cacheKey, JSON.stringify({
        data: spellingResponse.data,
        timestamp: Date.now()
      }));
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const refreshAnalysis = async () => {
    localStorage.removeItem(cacheKey);
    localStorage.removeItem(stateKey);
    setIgnoredErrors(new Set());
    setFixedErrors(new Set());
    setCurrentIndex(0);
    try {
      setLoading(true);
      const [docResponse, spellingResponse] = await Promise.all([
        documentsApi.getById(docId),
        spellingApi.check(docId, false, true)
      ]);
      setDocument(docResponse.data);
      setErrors(spellingResponse.data.errors || []);
      setByType(spellingResponse.data.by_type || {});
      localStorage.setItem(cacheKey, JSON.stringify({
        data: spellingResponse.data,
        timestamp: Date.now()
      }));
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const activeErrors = errors.filter(
    (_, index) => !ignoredErrors.has(index) && !fixedErrors.has(index)
  );

  const currentError = activeErrors.length > 0 ? activeErrors[Math.min(currentIndex, activeErrors.length - 1)] : null;

  const goToNext = () => {
    if (currentIndex < activeErrors.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const goToPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleIgnore = () => {
    if (currentError) {
      const originalIndex = errors.indexOf(currentError);
      setIgnoredErrors(prev => new Set([...prev, originalIndex]));
      // Ajuster l'index si nécessaire
      if (currentIndex >= activeErrors.length - 1) {
        setCurrentIndex(Math.max(0, currentIndex - 1));
      }
    }
  };

  const handleMarkFixed = () => {
    if (currentError) {
      const originalIndex = errors.indexOf(currentError);
      setFixedErrors(prev => new Set([...prev, originalIndex]));
      if (currentIndex >= activeErrors.length - 1) {
        setCurrentIndex(Math.max(0, currentIndex - 1));
      }
    }
  };

  const highlightError = (context, offset, length) => {
    if (!context) return context;
    const before = context.substring(0, offset);
    const error = context.substring(offset, offset + length);
    const after = context.substring(offset + length);
    return (
      <>
        {before}
        <mark style={{
          background: '#fecaca',
          padding: '0.125rem 0.25rem',
          borderRadius: '2px',
          fontWeight: '600'
        }}>
          {error}
        </mark>
        {after}
      </>
    );
  };

  if (loading) {
    return (
      <div className="empty-state">
        <Loader size={40} className="loading-spinner" />
        <p style={{ marginTop: '1rem' }}>Analyse orthographique en cours...</p>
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
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to={`/dashboard/${docId}`} className="btn btn-secondary">
            Tableau de bord
          </Link>
          <div>
            <h1 className="page-title">
              <SpellCheck size={28} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
              Correction orthographique
            </h1>
            <p className="page-subtitle">{document?.original_filename}</p>
          </div>
        </div>
      </div>

      {/* Statistiques */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: activeErrors.length > 0 ? '#ef4444' : '#22c55e' }}>
              {activeErrors.length}
            </div>
            <div style={{ color: 'var(--text-light)' }}>
              {activeErrors.length === 0 ? 'Aucune erreur restante' : 'erreur(s) à corriger'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button
              className="btn btn-secondary"
              onClick={refreshAnalysis}
              title="Relancer l'analyse"
              style={{ padding: '0.5rem' }}
            >
              <RefreshCw size={18} />
            </button>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: '600', color: '#6b7280' }}>
                {ignoredErrors.size}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Ignorées</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: '600', color: '#22c55e' }}>
                {fixedErrors.size}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Corrigées</div>
            </div>
          </div>
        </div>

        {/* Types d'erreurs */}
        {Object.keys(byType).length > 0 && (
          <div style={{
            marginTop: '1rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.5rem'
          }}>
            {Object.entries(byType).map(([type, count]) => (
              <span key={type} style={{
                padding: '0.25rem 0.75rem',
                background: 'var(--background)',
                borderRadius: '999px',
                fontSize: '0.75rem'
              }}>
                {type}: {count}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Erreur actuelle */}
      {activeErrors.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <Check size={64} style={{ color: '#22c55e', marginBottom: '1rem' }} />
          <h2 style={{ marginBottom: '0.5rem' }}>Félicitations !</h2>
          <p style={{ color: 'var(--text-light)' }}>
            {errors.length === 0
              ? 'Aucune erreur détectée dans votre rapport.'
              : 'Vous avez traité toutes les erreurs détectées.'
            }
          </p>
          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <Link to={`/training/${docId}`} className="btn btn-primary">
              S'entraîner aux questions
            </Link>
            <Link to={`/seb/${docId}`} className="btn btn-secondary">
              Discuter avec SEB
            </Link>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: '2rem' }}>
          {/* Navigation */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <button
              className="btn btn-secondary"
              onClick={goToPrev}
              disabled={currentIndex === 0}
            >
              <ChevronLeft size={20} /> Précédent
            </button>
            <span style={{ color: 'var(--text-light)' }}>
              {currentIndex + 1} / {activeErrors.length}
            </span>
            <button
              className="btn btn-secondary"
              onClick={goToNext}
              disabled={currentIndex >= activeErrors.length - 1}
            >
              Suivant <ChevronRight size={20} />
            </button>
          </div>

          {currentError && (
            <>
              {/* Type d'erreur */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1rem'
              }}>
                <AlertTriangle size={16} style={{ color: '#f59e0b' }} />
                <span style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
                  {currentError.category}
                  {currentError.page && ` • Page ${currentError.page}`}
                </span>
              </div>

              {/* Contexte avec erreur surlignée */}
              <div style={{
                padding: '1.5rem',
                background: 'var(--background)',
                borderRadius: 'var(--radius)',
                fontSize: '1.125rem',
                lineHeight: 1.6,
                marginBottom: '1.5rem'
              }}>
                {highlightError(
                  currentError.context,
                  currentError.context_offset,
                  currentError.context_length
                )}
              </div>

              {/* Message d'erreur */}
              <p style={{ marginBottom: '1rem', color: 'var(--text-light)' }}>
                {currentError.message}
              </p>

              {/* Suggestions */}
              {currentError.suggestions && currentError.suggestions.length > 0 && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-light)', marginBottom: '0.5rem' }}>
                    Suggestions :
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {currentError.suggestions.map((suggestion, index) => (
                      <span key={index} style={{
                        padding: '0.5rem 1rem',
                        background: index === 0 ? '#dcfce7' : 'var(--background)',
                        border: index === 0 ? '2px solid #22c55e' : '1px solid var(--border)',
                        borderRadius: 'var(--radius)',
                        fontWeight: index === 0 ? '600' : '400'
                      }}>
                        {suggestion}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* LLM Suggestion */}
              {currentError.llm_suggestion && (
                <div style={{
                  padding: '1rem',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: 'var(--radius)',
                  marginBottom: '1.5rem'
                }}>
                  <div style={{ fontSize: '0.75rem', color: '#1e40af', marginBottom: '0.25rem' }}>
                    Suggestion contextuelle (IA) :
                  </div>
                  <div style={{ fontWeight: '600', color: '#1e40af' }}>
                    {currentError.llm_suggestion}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button className="btn btn-secondary" onClick={handleIgnore}>
                  <X size={16} /> Ignorer
                </button>
                <button className="btn btn-primary" onClick={handleMarkFixed}>
                  <Check size={16} /> J'ai corrigé
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Info */}
      <div className="card" style={{ marginTop: '1.5rem', background: '#eff6ff', border: '1px solid #bfdbfe' }}>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
          <strong style={{ color: 'var(--primary)' }}>Conseil :</strong> Corrigez les erreurs directement dans votre document Word ou PDF,
          puis marquez-les comme corrigées ici pour suivre votre progression.
        </p>
      </div>
    </div>
  );
}

export default SpellingPage;
