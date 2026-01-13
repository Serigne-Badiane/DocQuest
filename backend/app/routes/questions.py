from flask import jsonify, request
from app.routes import questions_bp
from app.models import db, Document, Chunk, Question


@questions_bp.route('/document/<int:doc_id>', methods=['GET'])
def get_document_questions(doc_id):
    """
    Récupère toutes les questions d'un document.

    Query params:
        - grouped: Si 'true', groupe les questions par chunk
    """
    doc = Document.query.get_or_404(doc_id)
    grouped = request.args.get('grouped', 'false').lower() == 'true'

    chunks = Chunk.query.filter_by(document_id=doc_id)\
        .order_by(Chunk.chunk_index).all()

    if grouped:
        result = []
        for chunk in chunks:
            questions = Question.query.filter_by(chunk_id=chunk.id)\
                .order_by(Question.order_index).all()

            result.append({
                'chunk': {
                    'id': chunk.id,
                    'index': chunk.chunk_index,
                    'page_start': chunk.page_start,
                    'page_end': chunk.page_end,
                    'content_preview': chunk.content[:300] + '...' if len(chunk.content) > 300 else chunk.content,
                },
                'questions': [q.to_dict() for q in questions]
            })
        return jsonify(result)
    else:
        # Liste plate de toutes les questions
        questions = Question.query\
            .join(Chunk)\
            .filter(Chunk.document_id == doc_id)\
            .order_by(Chunk.chunk_index, Question.order_index)\
            .all()

        return jsonify([q.to_dict() for q in questions])


@questions_bp.route('/<int:question_id>', methods=['GET'])
def get_question(question_id):
    """Récupère une question spécifique avec son contexte."""
    question = Question.query.get_or_404(question_id)
    chunk = question.chunk

    return jsonify({
        'question': question.to_dict(),
        'context': {
            'chunk_id': chunk.id,
            'chunk_content': chunk.content,
            'page_start': chunk.page_start,
            'page_end': chunk.page_end,
            'document_id': chunk.document_id,
        }
    })


@questions_bp.route('/<int:question_id>', methods=['PATCH'])
def update_question(question_id):
    """
    Met à jour une question (pour que le prof puisse éditer).
    """
    question = Question.query.get_or_404(question_id)
    data = request.get_json()

    if 'content' in data:
        question.content = data['content']
    if 'question_type' in data:
        question.question_type = data['question_type']
    if 'difficulty' in data:
        question.difficulty = data['difficulty']
    if 'expected_answer' in data:
        question.expected_answer = data['expected_answer']

    db.session.commit()

    return jsonify(question.to_dict())


@questions_bp.route('/<int:question_id>', methods=['DELETE'])
def delete_question(question_id):
    """Supprime une question."""
    question = Question.query.get_or_404(question_id)
    db.session.delete(question)
    db.session.commit()

    return jsonify({'message': 'Question supprimée'}), 200


@questions_bp.route('/chunk/<int:chunk_id>', methods=['POST'])
def add_question_to_chunk(chunk_id):
    """
    Ajoute manuellement une question à un chunk (pour le prof).
    """
    chunk = Chunk.query.get_or_404(chunk_id)
    data = request.get_json()

    if not data or 'content' not in data:
        return jsonify({'error': 'Le contenu de la question est requis'}), 400

    # Trouver le prochain index
    max_order = db.session.query(db.func.max(Question.order_index))\
        .filter_by(chunk_id=chunk_id).scalar() or 0

    question = Question(
        chunk_id=chunk_id,
        content=data['content'],
        question_type=data.get('question_type', 'comprehension'),
        difficulty=data.get('difficulty', 'medium'),
        expected_answer=data.get('expected_answer'),
        order_index=max_order + 1,
    )

    db.session.add(question)
    db.session.commit()

    return jsonify(question.to_dict()), 201
