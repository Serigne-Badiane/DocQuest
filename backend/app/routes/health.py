from flask import jsonify
from app.routes import health_bp
from app.services.embedding import EmbeddingService
from app.services.llm import LLMService


@health_bp.route('/health', methods=['GET'])
def health_check():
    """Endpoint de santé pour vérifier l'état des services."""
    embedding_service = EmbeddingService()
    llm_service = LLMService()

    status = {
        'status': 'healthy',
        'services': {
            'database': True,  # Si on arrive ici, la DB fonctionne
            'ollama': {
                'embedding_model': embedding_service.check_model_available(),
                'llm_model': llm_service.check_model_available(),
            }
        }
    }

    # Vérifier si tous les services sont OK
    ollama_ok = all(status['services']['ollama'].values())
    if not ollama_ok:
        status['status'] = 'degraded'
        status['message'] = 'Certains modèles Ollama ne sont pas disponibles'

    return jsonify(status)
