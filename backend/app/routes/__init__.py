from flask import Blueprint

# Création des blueprints
documents_bp = Blueprint('documents', __name__, url_prefix='/api/documents')
questions_bp = Blueprint('questions', __name__, url_prefix='/api/questions')
chat_bp = Blueprint('chat', __name__, url_prefix='/api/chat')
health_bp = Blueprint('health', __name__, url_prefix='/api')

# Import des routes
from app.routes import documents, questions, chat, health

__all__ = ['documents_bp', 'questions_bp', 'chat_bp', 'health_bp']
