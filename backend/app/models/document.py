from datetime import datetime
from app.models import db


class Document(db.Model):
    """Modèle représentant un document uploadé (rapport de stage)."""

    __tablename__ = 'documents'

    id = db.Column(db.Integer, primary_key=True)
    filename = db.Column(db.String(255), nullable=False)
    original_filename = db.Column(db.String(255), nullable=False)
    file_type = db.Column(db.String(10), nullable=False)  # 'pdf' ou 'docx'
    file_size = db.Column(db.Integer)  # Taille en bytes

    # Métadonnées du document
    title = db.Column(db.String(500))
    author = db.Column(db.String(255))
    page_count = db.Column(db.Integer)

    # Statut de traitement
    status = db.Column(
        db.String(20),
        default='pending'
    )  # pending, processing, completed, error

    error_message = db.Column(db.Text)

    # Cache orthographique
    spelling_cache = db.Column(db.Text)           # JSON des résultats
    spelling_error_count = db.Column(db.Integer)   # Nombre d'erreurs

    # Progression du traitement
    progress_current = db.Column(db.Integer, default=0)  # Chunk actuel
    progress_total = db.Column(db.Integer, default=0)    # Total de chunks
    progress_stage = db.Column(db.String(50))            # extraction, chunking, embedding, questions

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    processed_at = db.Column(db.DateTime)

    # Relations
    chunks = db.relationship(
        'Chunk',
        backref='document',
        lazy='dynamic',
        cascade='all, delete-orphan'
    )

    def to_dict(self):
        return {
            'id': self.id,
            'filename': self.original_filename,
            'original_filename': self.original_filename,
            'file_type': self.file_type,
            'file_size': self.file_size,
            'title': self.title,
            'author': self.author,
            'page_count': self.page_count,
            'status': self.status,
            'error_message': self.error_message,
            'progress_current': self.progress_current,
            'progress_total': self.progress_total,
            'progress_stage': self.progress_stage,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'processed_at': self.processed_at.isoformat() if self.processed_at else None,
            'chunk_count': self.chunks.count(),
        }
