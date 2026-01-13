from datetime import datetime
from pgvector.sqlalchemy import Vector
from app.models import db


class Chunk(db.Model):
    """Modèle représentant un segment de texte d'un document."""

    __tablename__ = 'chunks'

    id = db.Column(db.Integer, primary_key=True)
    document_id = db.Column(
        db.Integer,
        db.ForeignKey('documents.id', ondelete='CASCADE'),
        nullable=False
    )

    # Contenu du chunk
    content = db.Column(db.Text, nullable=False)
    chunk_index = db.Column(db.Integer, nullable=False)  # Position dans le document

    # Métadonnées de localisation
    page_start = db.Column(db.Integer)
    page_end = db.Column(db.Integer)
    char_start = db.Column(db.Integer)
    char_end = db.Column(db.Integer)

    # Embedding vectoriel (dimension 768 pour nomic-embed-text)
    embedding = db.Column(Vector(768))

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relations
    questions = db.relationship(
        'Question',
        backref='chunk',
        lazy='dynamic',
        cascade='all, delete-orphan'
    )

    def to_dict(self, include_content=True):
        result = {
            'id': self.id,
            'document_id': self.document_id,
            'chunk_index': self.chunk_index,
            'page_start': self.page_start,
            'page_end': self.page_end,
            'question_count': self.questions.count(),
        }
        if include_content:
            result['content'] = self.content
        return result
