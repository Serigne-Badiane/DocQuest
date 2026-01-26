from flask import jsonify, request
from app.routes import chat_bp
from app.models import Document
from app.services.seb import SEBService

seb_service = SEBService()


@chat_bp.route('/seb/<int:document_id>', methods=['POST'])
def seb_chat(document_id):
    """
    Endpoint du chatbot SEB.

    Body JSON:
        - message: str (requis)
        - history: list (optionnel) - historique de conversation
    """
    data = request.get_json()

    if not data or 'message' not in data:
        return jsonify({'error': 'Le message est requis'}), 400

    # Vérifier que le document existe
    doc = Document.query.get(document_id)
    if not doc:
        return jsonify({'error': 'Document non trouvé'}), 404

    if doc.status != 'completed':
        return jsonify({'error': 'Le document n\'est pas encore traité'}), 400

    message = data['message']
    history = data.get('history', [])

    result = seb_service.chat(document_id, message, history)

    return jsonify(result)


@chat_bp.route('/seb/welcome', methods=['GET'])
def seb_welcome():
    """
    Retourne le message d'accueil de SEB.
    """
    return jsonify({
        'welcome_message': seb_service.get_welcome_message(),
        'quick_questions': seb_service.get_quick_questions()
    })


@chat_bp.route('/seb/<int:document_id>/suggestions', methods=['GET'])
def seb_suggestions(document_id):
    """
    Retourne des suggestions de questions contextuelles.
    """
    doc = Document.query.get(document_id)
    if not doc:
        return jsonify({'error': 'Document non trouvé'}), 404

    # Questions génériques + questions spécifiques au document
    from app.models import Question, Chunk

    generic_questions = seb_service.get_quick_questions()

    # Récupérer quelques questions générées pour ce document
    doc_questions = Question.query\
        .join(Chunk)\
        .filter(Chunk.document_id == document_id)\
        .limit(3)\
        .all()

    specific_questions = [
        f"Comment pourrais-je mieux expliquer: {q.content}" for q in doc_questions
    ]

    return jsonify({
        'generic': generic_questions,
        'specific': specific_questions,
        'document': doc.to_dict()
    })
