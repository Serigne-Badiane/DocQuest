from flask import jsonify
from app.routes import analysis_bp
from app.services.analysis import AnalysisService
from app.models.document import Document

analysis_service = AnalysisService()


@analysis_bp.route('/documents/<int:document_id>', methods=['GET'])
def get_document_analysis(document_id):
    """
    Retourne l'analyse complète d'un document.

    Returns:
        - quality: score, météo, détails
        - themes: distribution thématique
        - jargon: acronymes et termes techniques
        - structure: équilibre des sections
    """
    document = Document.query.get(document_id)
    if not document:
        return jsonify({"error": "Document non trouvé"}), 404

    if document.status != 'completed':
        return jsonify({"error": "Document pas encore traité"}), 400

    analysis = analysis_service.analyze_document(document_id)
    if not analysis:
        return jsonify({"error": "Erreur lors de l'analyse"}), 500

    return jsonify({
        "document_id": document_id,
        "filename": document.original_filename,
        "page_count": document.page_count,
        **analysis
    })
