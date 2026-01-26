from flask import Blueprint

# Création des blueprints
documents_bp = Blueprint('documents', __name__, url_prefix='/api/documents')
questions_bp = Blueprint('questions', __name__, url_prefix='/api/questions')
chat_bp = Blueprint('chat', __name__, url_prefix='/api/chat')
health_bp = Blueprint('health', __name__, url_prefix='/api')
analysis_bp = Blueprint('analysis', __name__, url_prefix='/api/analysis')
spelling_bp = Blueprint('spelling', __name__, url_prefix='/api/spelling')

# Import des routes
from app.routes import documents, questions, chat, health, analysis, spelling

__all__ = ['documents_bp', 'questions_bp', 'chat_bp', 'health_bp', 'analysis_bp', 'spelling_bp']
