import json
from flask import jsonify, request
from app.routes import spelling_bp
from app.models.document import Document
from app.models import db
from app.services.spelling import SpellingService

spelling_service = SpellingService()


@spelling_bp.route('/documents/<int:document_id>', methods=['GET'])
def get_spelling_errors(document_id):
    """
    Retourne les erreurs d'orthographe d'un document.
    Utilise le cache si disponible (pré-calculé au traitement).

    Query params:
        - enhance: "true" pour enrichir avec LLM (défaut: false pour rapidité)
        - refresh: "true" pour forcer un recalcul
    """
    document = Document.query.get(document_id)
    if not document:
        return jsonify({"error": "Document non trouvé"}), 404

    if document.status != 'completed':
        return jsonify({"error": "Document pas encore traité"}), 400

    refresh = request.args.get('refresh', 'false').lower() == 'true'
    enhance = request.args.get('enhance', 'false').lower() == 'true'

    # Utiliser le cache si disponible et pas de refresh demandé
    if not refresh and document.spelling_cache:
        try:
            result = json.loads(document.spelling_cache)
            return jsonify({
                **result,
                "filename": document.original_filename,
                "cached": True
            })
        except (json.JSONDecodeError, TypeError):
            pass

    # Sinon, analyser et mettre en cache
    result = spelling_service.check_document(document_id, enhance_with_llm=enhance)

    # Mettre à jour le cache
    document.spelling_cache = json.dumps(result)
    document.spelling_error_count = result.get('total_errors', 0)
    db.session.commit()

    return jsonify({
        **result,
        "filename": document.original_filename,
        "cached": False
    })


@spelling_bp.route('/health', methods=['GET'])
def spelling_health():
    """
    Vérifie si le service LanguageTool est disponible.
    """
    is_healthy = spelling_service.check_health()
    return jsonify({
        "service": "languagetool",
        "status": "healthy" if is_healthy else "unavailable"
    }), 200 if is_healthy else 503
