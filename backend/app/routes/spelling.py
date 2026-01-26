from flask import jsonify, request
from app.routes import spelling_bp
from app.models.document import Document
from app.services.spelling import SpellingService

spelling_service = SpellingService()


@spelling_bp.route('/documents/<int:document_id>', methods=['GET'])
def get_spelling_errors(document_id):
    """
    Retourne les erreurs d'orthographe d'un document.

    Query params:
        - enhance: "true" pour enrichir avec LLM (défaut: false pour rapidité)
    """
    document = Document.query.get(document_id)
    if not document:
        return jsonify({"error": "Document non trouvé"}), 404

    if document.status != 'completed':
        return jsonify({"error": "Document pas encore traité"}), 400

    # Paramètre pour activer/désactiver l'enrichissement LLM
    enhance = request.args.get('enhance', 'false').lower() == 'true'

    result = spelling_service.check_document(document_id, enhance_with_llm=enhance)

    return jsonify({
        **result,
        "filename": document.original_filename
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
