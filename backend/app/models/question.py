from datetime import datetime
from app.models import db


class Question(db.Model):
    """Modèle représentant une question générée pour un chunk."""

    __tablename__ = 'questions'

    id = db.Column(db.Integer, primary_key=True)
    chunk_id = db.Column(
        db.Integer,
        db.ForeignKey('chunks.id', ondelete='CASCADE'),
        nullable=False
    )

    # Contenu de la question
    content = db.Column(db.Text, nullable=False)
    question_type = db.Column(db.String(50))  # comprehension, evaluation, verification

    # Réponse attendue (optionnel, pour le mode entraînement)
    expected_answer = db.Column(db.Text)

    # Métadonnées
    difficulty = db.Column(db.String(20))  # easy, medium, hard
    order_index = db.Column(db.Integer)  # Ordre d'affichage

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'chunk_id': self.chunk_id,
            'content': self.content,
            'question_type': self.question_type,
            'expected_answer': self.expected_answer,
            'difficulty': self.difficulty,
            'order_index': self.order_index,
        }
