import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { documentsApi } from '../services/api';

function UploadPage() {
  const navigate = useNavigate();
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      handleUpload(file);
    }
  }, []);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleUpload(file);
    }
  };

  const handleUpload = async (file) => {
    // Validation
    const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!validTypes.includes(file.type)) {
      setError('Format non supporté. Utilisez PDF ou DOCX.');
      return;
    }

    setError(null);
    setSuccess(null);
    setUploading(true);
    setProgress(0);

    try {
      const response = await documentsApi.upload(file, setProgress);
      setSuccess(`Document "${file.name}" importé avec succès !`);

      // Rediriger vers le document après 2s
      setTimeout(() => {
        navigate(`/teacher/documents/${response.data.id}`);
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'upload');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Importer un rapport</h1>
        <p className="page-subtitle">
          Importez un rapport de stage (PDF ou DOCX) pour générer des questions d'évaluation.
        </p>
      </div>

      <div className="card">
        <div
          className={`upload-zone ${dragOver ? 'dragover' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-input').click()}
        >
          <input
            id="file-input"
            type="file"
            accept=".pdf,.docx"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />

          {uploading ? (
            <>
              <div className="loading-spinner" style={{ width: 40, height: 40, marginBottom: '1rem' }} />
              <p>Upload en cours... {progress}%</p>
              <div
                style={{
                  width: '200px',
                  height: '4px',
                  background: 'var(--border)',
                  borderRadius: '2px',
                  margin: '1rem auto',
                }}
              >
                <div
                  style={{
                    width: `${progress}%`,
                    height: '100%',
                    background: 'var(--primary)',
                    borderRadius: '2px',
                    transition: 'width 0.3s',
                  }}
                />
              </div>
            </>
          ) : (
            <>
              <Upload size={48} className="upload-zone-icon" />
              <p className="upload-zone-text">
                <strong>Cliquez pour sélectionner</strong> ou glissez-déposez
              </p>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-light)', marginTop: '0.5rem' }}>
                PDF ou DOCX (max. 50 MB)
              </p>
            </>
          )}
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
              marginTop: '1rem',
            }}
          >
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '1rem',
              background: '#dcfce7',
              borderRadius: 'var(--radius)',
              color: '#166534',
              marginTop: '1rem',
            }}
          >
            <CheckCircle size={20} />
            {success}
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Comment ça marche ?</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
          <div>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: 'var(--primary)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                marginBottom: '0.75rem',
              }}
            >
              1
            </div>
            <h4 style={{ marginBottom: '0.5rem' }}>Import</h4>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
              Importez le rapport de stage de l'étudiant
            </p>
          </div>
          <div>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: 'var(--primary)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                marginBottom: '0.75rem',
              }}
            >
              2
            </div>
            <h4 style={{ marginBottom: '0.5rem' }}>Analyse</h4>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
              L'IA analyse le contenu et génère des questions
            </p>
          </div>
          <div>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: 'var(--primary)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                marginBottom: '0.75rem',
              }}
            >
              3
            </div>
            <h4 style={{ marginBottom: '0.5rem' }}>Evaluation</h4>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
              Utilisez les questions pour la soutenance
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UploadPage;
