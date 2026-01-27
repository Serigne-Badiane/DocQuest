import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Sun, Cloud, CloudRain, BarChart3, FileText, Hash,
  ChevronRight, AlertCircle, Loader, BookOpen, Clock,
  AlertTriangle, CheckCircle, Info, Lightbulb
} from 'lucide-react';
import { analysisApi, documentsApi } from '../services/api';

function DashboardPage() {
  const { docId } = useParams();
  const [document, setDocument] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, [docId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [docResponse, analysisResponse] = await Promise.all([
        documentsApi.getById(docId),
        analysisApi.getAnalysis(docId)
      ]);
      setDocument(docResponse.data);
      setAnalysis(analysisResponse.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const getWeatherIcon = (weather) => {
    switch (weather) {
      case 'sunny':
        return <Sun size={48} style={{ color: '#f59e0b' }} />;
      case 'cloudy':
        return <Cloud size={48} style={{ color: '#6b7280' }} />;
      case 'rainy':
        return <CloudRain size={48} style={{ color: '#3b82f6' }} />;
      default:
        return <Cloud size={48} />;
    }
  };

  const getScoreColor = (score) => {
    if (score >= 75) return '#22c55e';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getTipIcon = (type) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle size={20} style={{ color: '#f59e0b' }} />;
      case 'success':
        return <CheckCircle size={20} style={{ color: '#22c55e' }} />;
      case 'info':
        return <Info size={20} style={{ color: '#3b82f6' }} />;
      default:
        return <Lightbulb size={20} style={{ color: '#6b7280' }} />;
    }
  };

  const getTipStyle = (type) => {
    switch (type) {
      case 'warning':
        return { background: '#fef3c7', borderColor: '#fcd34d', color: '#92400e' };
      case 'success':
        return { background: '#f0fdf4', borderColor: '#86efac', color: '#166534' };
      case 'info':
        return { background: '#eff6ff', borderColor: '#93c5fd', color: '#1e40af' };
      default:
        return { background: '#f9fafb', borderColor: '#d1d5db', color: '#374151' };
    }
  };

  if (loading) {
    return (
      <div className="empty-state">
        <Loader size={40} className="loading-spinner" />
        <p style={{ marginTop: '1rem' }}>Analyse en cours...</p>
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

  const { quality, themes, jargon, structure, stats, tips } = analysis;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/training" className="btn btn-secondary">
            Mes rapports
          </Link>
          <div>
            <h1 className="page-title">Tableau de bord</h1>
            <p className="page-subtitle">{document?.original_filename}</p>
          </div>
        </div>
      </div>

      {/* Conseils personnalisés */}
      {tips && tips.length > 0 && (
        <div style={{ marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {tips.map((tip, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
                padding: '1rem',
                borderRadius: 'var(--radius)',
                border: '1px solid',
                ...getTipStyle(tip.type)
              }}
            >
              {getTipIcon(tip.type)}
              <div>
                <strong style={{ display: 'block', marginBottom: '0.25rem' }}>{tip.title}</strong>
                <span style={{ fontSize: '0.875rem' }}>{tip.message}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Statistiques rapides */}
      {stats && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BookOpen size={20} />
            Statistiques du rapport
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem' }}>
            <div style={{ textAlign: 'center', padding: '1rem', background: '#f9fafb', borderRadius: 'var(--radius)' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                {stats.page_count}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Pages</div>
            </div>
            <div style={{ textAlign: 'center', padding: '1rem', background: '#f9fafb', borderRadius: 'var(--radius)' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                {stats.word_count?.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Mots</div>
            </div>
            <div style={{ textAlign: 'center', padding: '1rem', background: '#f9fafb', borderRadius: 'var(--radius)' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                {stats.reading_time_minutes} min
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Temps de lecture</div>
            </div>
            <div style={{ textAlign: 'center', padding: '1rem', background: '#f9fafb', borderRadius: 'var(--radius)' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                {stats.avg_words_per_sentence}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Mots/phrase</div>
            </div>
            <div style={{ textAlign: 'center', padding: '1rem', background: '#f9fafb', borderRadius: 'var(--radius)' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                {stats.vocabulary_richness}%
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Richesse vocab.</div>
            </div>
          </div>
        </div>
      )}

      {/* Météo qualité */}
      <div className="card" style={{ marginBottom: '1.5rem', textAlign: 'center', padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2rem' }}>
          {getWeatherIcon(quality.weather)}
          <div>
            <div style={{
              fontSize: '3rem',
              fontWeight: 'bold',
              color: getScoreColor(quality.score)
            }}>
              {quality.score}%
            </div>
            <div style={{ fontSize: '1.25rem', color: 'var(--text-light)' }}>
              {quality.weather_label}
            </div>
          </div>
        </div>

        {/* Détails du score */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, 1fr)',
          gap: '1rem',
          marginTop: '2rem',
          paddingTop: '1.5rem',
          borderTop: '1px solid var(--border)'
        }}>
          {[
            { key: 'length', label: 'Longueur' },
            { key: 'vocabulary', label: 'Vocabulaire' },
            { key: 'balance', label: 'Équilibre' },
            { key: 'repetition', label: 'Répétitions' },
            { key: 'technical', label: 'Technique' },
            { key: 'spelling', label: 'Orthographe' }
          ].map(({ key, label }) => (
            <div key={key}>
              <div style={{
                fontSize: '1.5rem',
                fontWeight: '600',
                color: getScoreColor(quality.details[key])
              }}>
                {quality.details[key]}%
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Distribution thématique */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart3 size={20} />
            Distribution thématique
          </h3>
          {themes.length === 0 ? (
            <p style={{ color: 'var(--text-light)' }}>Pas assez de données</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {themes.map((theme, index) => (
                <div key={index}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span style={{ fontSize: '0.875rem' }}>{theme.name}</span>
                    <span style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
                      {theme.percentage}%
                    </span>
                  </div>
                  <div style={{
                    height: '8px',
                    background: 'var(--border)',
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${theme.percentage}%`,
                      height: '100%',
                      background: `hsl(${220 - index * 30}, 70%, 50%)`,
                      borderRadius: '4px'
                    }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Structure */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={20} />
            Structure du document
          </h3>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '1rem',
            padding: '0.75rem',
            background: structure.balanced ? '#f0fdf4' : '#fef3c7',
            borderRadius: 'var(--radius)',
            color: structure.balanced ? '#166534' : '#92400e'
          }}>
            {structure.balanced ? '✓ Structure équilibrée' : '⚠ Structure déséquilibrée'}
          </div>
          {structure.sections.map((section, index) => (
            <div key={index} style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '0.5rem 0',
              borderBottom: index < structure.sections.length - 1 ? '1px solid var(--border)' : 'none'
            }}>
              <span>{section.name}</span>
              <span style={{ color: 'var(--text-light)' }}>{section.percentage}%</span>
            </div>
          ))}
          {structure.recommendation && (
            <p style={{
              marginTop: '1rem',
              fontSize: '0.875rem',
              color: '#92400e',
              background: '#fef3c7',
              padding: '0.75rem',
              borderRadius: 'var(--radius)'
            }}>
              {structure.recommendation}
            </p>
          )}
        </div>

        {/* Acronymes non expliqués */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Hash size={20} />
            Acronymes et termes techniques
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
            <div>
              <h4 style={{
                marginBottom: '0.75rem',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <AlertTriangle size={16} style={{ color: '#f59e0b' }} />
                Acronymes non définis ({jargon.total_unexplained || 0})
              </h4>
              {(!jargon.unexplained_acronyms || jargon.unexplained_acronyms.length === 0) ? (
                <p style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>
                  Tous les acronymes sont bien définis
                </p>
              ) : (
                <>
                  <p style={{ fontSize: '0.75rem', color: '#92400e', marginBottom: '0.5rem' }}>
                    Ces acronymes sont utilisés mais ne semblent pas être expliqués dans le rapport :
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {jargon.unexplained_acronyms.map((item, index) => (
                      <span key={index} style={{
                        padding: '0.25rem 0.75rem',
                        background: '#fef3c7',
                        color: '#92400e',
                        borderRadius: '999px',
                        fontSize: '0.875rem',
                        border: '1px solid #fcd34d'
                      }}>
                        {item.term} ({item.count}x)
                      </span>
                    ))}
                  </div>
                </>
              )}

              {jargon.explained_acronyms && jargon.explained_acronyms.length > 0 && (
                <div style={{ marginTop: '1rem' }}>
                  <h4 style={{
                    marginBottom: '0.5rem',
                    fontSize: '0.875rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <CheckCircle size={16} style={{ color: '#22c55e' }} />
                    Acronymes définis ({jargon.total_explained || 0})
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {jargon.explained_acronyms.map((item, index) => (
                      <span key={index} style={{
                        padding: '0.25rem 0.75rem',
                        background: '#f0fdf4',
                        color: '#166534',
                        borderRadius: '999px',
                        fontSize: '0.875rem',
                        border: '1px solid #86efac'
                      }}>
                        {item.term}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div>
              <h4 style={{ marginBottom: '0.75rem', color: 'var(--text-light)', fontSize: '0.875rem' }}>
                Termes techniques ({jargon.total_technical})
              </h4>
              {jargon.technical_terms.length === 0 ? (
                <p style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Aucun terme technique détecté</p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {jargon.technical_terms.map((item, index) => (
                    <span key={index} style={{
                      padding: '0.25rem 0.75rem',
                      background: '#e0e7ff',
                      color: '#3730a3',
                      borderRadius: '999px',
                      fontSize: '0.875rem'
                    }}>
                      {item.term} ({item.count})
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="card" style={{ marginTop: '1.5rem', background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
        <h3 style={{ marginBottom: '1rem', color: '#166534' }}>Prochaines étapes</h3>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link to={`/spelling/${docId}`} className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
            Vérifier l'orthographe <ChevronRight size={16} />
          </Link>
          <Link to={`/training/${docId}`} className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
            S'entraîner aux questions <ChevronRight size={16} />
          </Link>
          <Link to={`/seb/${docId}`} className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
            Discuter avec SEB <ChevronRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
