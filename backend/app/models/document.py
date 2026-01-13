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
            'file_type': self.file_type,
            'file_size': self.file_size,
            'title': self.title,
            'author': self.author,
            'page_count': self.page_count,
            'status': self.status,
            'error_message': self.error_message,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'processed_at': self.processed_at.isoformat() if self.processed_at else None,
            'chunk_count': self.chunks.count(),
        }
