from flask import Flask
from flask_cors import CORS
from app.config import Config
from app.models import db


def create_app(config_class=Config):
    """Factory pour créer l'application Flask."""
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Extensions
    CORS(app)
    db.init_app(app)

    # Enregistrement des blueprints
    from app.routes import documents_bp, questions_bp, chat_bp, health_bp, analysis_bp, spelling_bp
    app.register_blueprint(documents_bp)
    app.register_blueprint(questions_bp)
    app.register_blueprint(chat_bp)
    app.register_blueprint(health_bp)
    app.register_blueprint(analysis_bp)
    app.register_blueprint(spelling_bp)

    # Création des tables (dev only)
    with app.app_context():
        # Activer pgvector
        db.session.execute(db.text('CREATE EXTENSION IF NOT EXISTS vector'))
        db.session.commit()
        db.create_all()

        # Ajouter les colonnes manquantes si besoin (pas de migration Alembic)
        try:
            db.session.execute(db.text(
                "ALTER TABLE documents ADD COLUMN IF NOT EXISTS spelling_cache TEXT"
            ))
            db.session.execute(db.text(
                "ALTER TABLE documents ADD COLUMN IF NOT EXISTS spelling_error_count INTEGER"
            ))
            db.session.commit()
        except Exception:
            db.session.rollback()

    return app


app = create_app()
