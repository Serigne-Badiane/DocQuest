import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """Configuration de l'application DocQuest."""

    # Flask
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-prod')
    FLASK_ENV = os.getenv('FLASK_ENV', 'development')

    # Base de données
    DATABASE_URL = os.getenv(
        'DATABASE_URL',
        'postgresql://docquest:docquest_secret@localhost:5432/docquest'
    )
    SQLALCHEMY_DATABASE_URI = DATABASE_URL
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Ollama
    OLLAMA_BASE_URL = os.getenv('OLLAMA_BASE_URL', 'http://localhost:11434')
    LLM_MODEL = os.getenv('LLM_MODEL', 'mixtral:8x7b')
    EMBEDDING_MODEL = os.getenv('EMBEDDING_MODEL', 'nomic-embed-text')

    # Chunking
    CHUNK_SIZE = int(os.getenv('CHUNK_SIZE', '1500'))
    CHUNK_OVERLAP = int(os.getenv('CHUNK_OVERLAP', '200'))

    # Génération de questions
    QUESTIONS_PER_CHUNK = int(os.getenv('QUESTIONS_PER_CHUNK', '3'))
    MAX_QUESTIONS = int(os.getenv('MAX_QUESTIONS', '50'))

    # Uploads
    UPLOAD_FOLDER = os.getenv('UPLOAD_FOLDER', '/app/uploads')
    MAX_CONTENT_LENGTH = 50 * 1024 * 1024  # 50 MB max
    ALLOWED_EXTENSIONS = {'pdf', 'docx'}

    # LanguageTool
    LANGUAGETOOL_URL = os.getenv('LANGUAGETOOL_URL', 'http://localhost:8010')
