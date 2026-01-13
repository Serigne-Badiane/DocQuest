from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

from app.models.document import Document
from app.models.chunk import Chunk
from app.models.question import Question

__all__ = ['db', 'Document', 'Chunk', 'Question']
