import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Trash2, Eye, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { documentsApi } from '../services/api';

function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const response = await documentsApi.getAll();
      setDocuments(response.data);
    } catch (err) {
      setError('Erreur lors du chargement des documents');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Supprimer "${name}" ?`)) return;

    try {
      await documentsApi.delete(id);
      setDocuments(documents.filter((d) => d.id !== id));
    } catch (err) {
      setError('Erreur lors de la suppression');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="badge badge-success">
            <CheckCircle size={12} /> Prêt
          </span>
        );
      case 'processing':
        return (
          <span className="badge badge-warning">
            <Clock size={12} /> En cours
          </span>
        );
      case 'error':
        return (
          <span className="badge badge-error">
            <AlertCircle size={12} /> Erreur
          </span>
        );
      default:
        return (
          <span className="badge badge-info">
            <Clock size={12} /> En attente
          </span>
        );
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner" />
        <p style={{ marginTop: '1rem' }}>Chargement...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mes documents</h1>
        <p className="page-subtitle">
          Gérez vos rapports importés et consultez les questions générées.
        </p>
      </div>

      {error && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '1rem',
            background: '#fee2e2',
            borderRadius: 'var(--radius)',
            color: '#991b1b',
            marginBottom: '1rem',
          }}
        >
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {documents.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <FileText size={48} className="empty-state-icon" />
            <p>Aucun document importé</p>
            <Link to="/teacher/upload" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Importer un rapport
            </Link>
          </div>
        </div>
      ) : (
        <div>
          {documents.map((doc) => (
            <div key={doc.id} className="document-item">
              <div className="document-icon">
                <FileText size={20} />
              </div>
              <div className="document-info">
                <div className="document-name">{doc.original_filename}</div>
                <div className="document-meta">
                  {doc.page_count && `${doc.page_count} pages • `}
                  {formatDate(doc.created_at)}
                </div>
              </div>
              {getStatusBadge(doc.status)}
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link
                  to={`/teacher/documents/${doc.id}`}
                  className="btn btn-secondary"
                  title="Voir les questions"
                >
                  <Eye size={16} />
                </Link>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDelete(doc.id, doc.original_filename)}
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

export default DocumentsPage;
