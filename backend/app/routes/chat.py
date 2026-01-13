from flask import jsonify, request
from app.routes import chat_bp
from app.models import Document
from app.services.rag import RAGService


@chat_bp.route('/query', methods=['POST'])
def chat_query():
    """
    Endpoint principal du chatbot RAG.

    Body JSON:
        - question: str (requis)
        - document_id: int (optionnel, si absent recherche dans tous les docs)
    """
    data = request.get_json()

    if not data or 'question' not in data:
        return jsonify({'error': 'La question est requise'}), 400

    question = data['question']
    document_id = data.get('document_id')

    rag_service = RAGService()

    if document_id:
        # Vérifier que le document existe
        doc = Document.query.get(document_id)
        if not doc:
            return jsonify({'error': 'Document non trouvé'}), 404

        if doc.status != 'completed':
            return jsonify({'error': 'Le document n\'est pas encore traité'}), 400

        result = rag_service.query(question, document_id)
    else:
        result = rag_service.query_all_documents(question)

    return jsonify(result)


@chat_bp.route('/suggest', methods=['POST'])
def suggest_questions():
    """
    Suggère des questions basées sur le contenu du document.
    Utile pour guider l'utilisateur sur ce qu'il peut demander.
    """
    data = request.get_json()
    document_id = data.get('document_id')

    if not document_id:
        return jsonify({'error': 'document_id est requis'}), 400

    doc = Document.query.get_or_404(document_id)

    # Récupérer quelques questions existantes comme suggestions
    from app.models import Question, Chunk

    sample_questions = Question.query\
        .join(Chunk)\
        .filter(Chunk.document_id == document_id)\
        .limit(5)\
        .all()

    suggestions = [
        "De quoi parle ce rapport ?",
        "Quelles sont les compétences mentionnées ?",
        "L'étudiant parle-t-il de difficultés rencontrées ?",
    ]

    # Ajouter des questions générées
    for q in sample_questions:
        suggestions.append(q.content)

    return jsonify({
        'document': doc.to_dict(),
        'suggestions': suggestions[:8]  # Max 8 suggestions
    })
