import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, AlertCircle, CheckCircle, FileText, Loader } from 'lucide-react';
import { documentsApi } from '../services/api';

const STAGE_LABELS = {
  pending: 'En attente...',
  extraction: 'Extraction du texte...',
  chunking: 'Découpage en sections...',
  embedding: 'Analyse sémantique...',
  questions: 'Génération des questions...',
  completed: 'Terminé !',
};

function UploadPage() {
  const navigate = useNavigate();
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(null);
  const [error, setError] = useState(null);
  const [documentId, setDocumentId] = useState(null);
  const pollingRef = useRef(null);

  // Polling de la progression
  useEffect(() => {
    if (documentId && processing) {
      pollingRef.current = setInterval(async () => {
        try {
          const response = await documentsApi.getProgress(documentId);
          setProcessingProgress(response.data);

          if (response.data.status === 'completed') {
            clearInterval(pollingRef.current);
            setProcessing(false);
            setTimeout(() => {
              navigate(`/teacher/documents/${documentId}`);
            }, 1500);
          } else if (response.data.status === 'error') {
            clearInterval(pollingRef.current);
            setProcessing(false);
            setError(response.data.error_message || 'Erreur lors du traitement');
          }
        } catch (err) {
          console.error('Erreur polling:', err);
        }
      }, 2000);
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [documentId, processing, navigate]);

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
    const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!validTypes.includes(file.type)) {
      setError('Format non supporté. Utilisez PDF ou DOCX.');
      return;
    }

    setError(null);
    setUploading(true);
    setUploadProgress(0);
    setProcessingProgress(null);

    try {
      const response = await documentsApi.upload(file, setUploadProgress);
      setDocumentId(response.data.id);
      setUploading(false);
      setProcessing(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'upload');
      setUploading(false);
    }
  };

  const renderProgress = () => {
    if (uploading) {
      return (
        <>
          <Loader size={40} className="loading-spinner" style={{ marginBottom: '1rem' }} />
          <p style={{ fontWeight: 500 }}>Upload en cours... {uploadProgress}%</p>
          <div style={{ width: '300px', height: '8px', background: 'var(--border)', borderRadius: '4px', margin: '1rem auto' }}>
            <div style={{ width: `${uploadProgress}%`, height: '100%', background: 'var(--primary)', borderRadius: '4px', transition: 'width 0.3s' }} />
          </div>
        </>
      );
    }

    if (processing && processingProgress) {
      const { stage, percentage, current, total } = processingProgress;
      return (
        <>
          <Loader size={40} className="loading-spinner" style={{ marginBottom: '1rem' }} />
          <p style={{ fontWeight: 500 }}>{STAGE_LABELS[stage] || 'Traitement...'}</p>
          {total > 0 && stage !== 'extraction' && stage !== 'chunking' && (
            <p style={{ fontSize: '0.875rem', color: 'var(--text-light)', marginTop: '0.5rem' }}>
              Section {current} / {total}
            </p>
          )}
          <div style={{ width: '300px', height: '8px', background: 'var(--border)', borderRadius: '4px', margin: '1rem auto' }}>
            <div style={{ width: `${percentage}%`, height: '100%', background: 'var(--success)', borderRadius: '4px', transition: 'width 0.5s' }} />
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>{percentage}%</p>
        </>
      );
    }

    if (processingProgress?.status === 'completed') {
      return (
        <>
          <CheckCircle size={48} style={{ color: 'var(--success)', marginBottom: '1rem' }} />
          <p style={{ fontWeight: 500, color: 'var(--success)' }}>Traitement terminé !</p>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-light)', marginTop: '0.5rem' }}>
            Redirection en cours...
          </p>
        </>
      );
    }

    return (
      <>
        <Upload size={48} className="upload-zone-icon" />
        <p className="upload-zone-text">
          <strong>Cliquez pour sélectionner</strong> ou glissez-déposez
        </p>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-light)', marginTop: '0.5rem' }}>
          PDF ou DOCX (max. 50 MB)
        </p>
      </>
    );
  };

  const isProcessing = uploading || processing;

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
          onDragOver={!isProcessing ? handleDragOver : undefined}
          onDragLeave={!isProcessing ? handleDragLeave : undefined}
          onDrop={!isProcessing ? handleDrop : undefined}
          onClick={!isProcessing ? () => document.getElementById('file-input').click() : undefined}
          style={isProcessing ? { cursor: 'default', borderStyle: 'solid' } : {}}
        >
          <input
            id="file-input"
            type="file"
            accept=".pdf,.docx"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
            disabled={isProcessing}
          />
          {renderProgress()}
        </div>

        {error && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '1rem',
            background: '#fee2e2', borderRadius: 'var(--radius)', color: '#991b1b', marginTop: '1rem'
          }}>
            <AlertCircle size={20} />
            {error}
          </div>
        )}
      </div>

      {!isProcessing && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Comment ça marche ?</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
            <div>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', marginBottom: '0.75rem' }}>1</div>
              <h4 style={{ marginBottom: '0.5rem' }}>Import</h4>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>Importez le rapport de stage</p>
            </div>
            <div>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', marginBottom: '0.75rem' }}>2</div>
              <h4 style={{ marginBottom: '0.5rem' }}>Analyse</h4>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>L'IA analyse et génère des questions</p>
            </div>
            <div>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', marginBottom: '0.75rem' }}>3</div>
              <h4 style={{ marginBottom: '0.5rem' }}>Evaluation</h4>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>Utilisez les questions pour la soutenance</p>
            </div>
          </div>
        </div>
      )}

      {isProcessing && (
        <div className="card" style={{ marginTop: '1.5rem', background: '#eff6ff', border: '1px solid #bfdbfe' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <FileText size={20} style={{ color: 'var(--primary)' }} />
            <div>
              <strong style={{ color: 'var(--primary)' }}>Traitement en cours</strong>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-light)', marginTop: '0.25rem' }}>
                L'analyse peut prendre plusieurs minutes selon la taille du document. Vous pouvez rester sur cette page ou naviguer ailleurs.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UploadPage;
