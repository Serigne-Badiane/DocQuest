import os
import uuid
from datetime import datetime
from flask import jsonify, request, current_app
from werkzeug.utils import secure_filename
from app.routes import documents_bp
from app.models import db, Document, Chunk, Question
from app.services.document import DocumentService
from app.services.chunking import ChunkingService
from app.services.embedding import EmbeddingService
from app.services.llm import LLMService
from app.config import Config


def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in Config.ALLOWED_EXTENSIONS


@documents_bp.route('', methods=['GET'])
def list_documents():
    """Liste tous les documents."""
    documents = Document.query.order_by(Document.created_at.desc()).all()
    return jsonify([doc.to_dict() for doc in documents])


@documents_bp.route('/<int:doc_id>', methods=['GET'])
def get_document(doc_id):
    """Récupère un document par son ID."""
    doc = Document.query.get_or_404(doc_id)
    return jsonify(doc.to_dict())


@documents_bp.route('', methods=['POST'])
def upload_document():
    """Upload et traite un nouveau document."""
    if 'file' not in request.files:
        return jsonify({'error': 'Aucun fichier fourni'}), 400

    file = request.files['file']

    if file.filename == '':
        return jsonify({'error': 'Aucun fichier sélectionné'}), 400

    if not allowed_file(file.filename):
        return jsonify({'error': 'Type de fichier non supporté. Utilisez PDF ou DOCX'}), 400

    # Sauvegarder le fichier
    original_filename = secure_filename(file.filename)
    file_ext = original_filename.rsplit('.', 1)[1].lower()
    unique_filename = f"{uuid.uuid4()}.{file_ext}"
    file_path = os.path.join(Config.UPLOAD_FOLDER, unique_filename)

    os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
    file.save(file_path)

    # Créer l'entrée en base
    doc = Document(
        filename=unique_filename,
        original_filename=original_filename,
        file_type=file_ext,
        file_size=os.path.getsize(file_path),
        status='processing'
    )
    db.session.add(doc)
    db.session.commit()

    # Traiter le document (synchrone pour le MVP)
    try:
        _process_document(doc, file_path)
        doc.status = 'completed'
        doc.processed_at = datetime.utcnow()
    except Exception as e:
        doc.status = 'error'
        doc.error_message = str(e)

    db.session.commit()

    return jsonify(doc.to_dict()), 201


def _process_document(doc: Document, file_path: str):
    """Pipeline de traitement du document."""
    # 1. Extraction du texte
    doc_service = DocumentService()
    extraction = doc_service.extract_text(file_path)

    doc.title = extraction['metadata'].get('title') or doc.original_filename
    doc.author = extraction['metadata'].get('author')
    doc.page_count = extraction.get('page_count')

    # 2. Chunking
    chunking_service = ChunkingService()

    if extraction.get('pages'):
        chunks_data = chunking_service.split_with_pages(extraction['pages'])
    else:
        chunks_data = chunking_service.split_text(extraction['text'])

    # 3. Embedding et génération de questions pour chaque chunk
    embedding_service = EmbeddingService()
    llm_service = LLMService()

    for chunk_data in chunks_data:
        # Créer le chunk
        chunk = Chunk(
            document_id=doc.id,
            content=chunk_data['content'],
            chunk_index=chunk_data['index'],
            page_start=chunk_data.get('page_start'),
            page_end=chunk_data.get('page_end'),
            char_start=chunk_data.get('char_start'),
            char_end=chunk_data.get('char_end'),
        )

        # Générer l'embedding
        chunk.embedding = embedding_service.embed_text(chunk_data['content'])

        db.session.add(chunk)
        db.session.flush()  # Pour obtenir l'ID du chunk

        # Générer les questions
        questions = llm_service.generate_questions(chunk_data['content'])

        for q_data in questions:
            question = Question(
                chunk_id=chunk.id,
                content=q_data['content'],
                question_type=q_data.get('question_type'),
                difficulty=q_data.get('difficulty'),
                order_index=q_data.get('order_index', 0),
            )
            db.session.add(question)

    db.session.commit()


@documents_bp.route('/<int:doc_id>', methods=['DELETE'])
def delete_document(doc_id):
    """Supprime un document et ses données associées."""
    doc = Document.query.get_or_404(doc_id)

    # Supprimer le fichier physique
    file_path = os.path.join(Config.UPLOAD_FOLDER, doc.filename)
    if os.path.exists(file_path):
        os.remove(file_path)

    db.session.delete(doc)
    db.session.commit()

    return jsonify({'message': 'Document supprimé'}), 200


@documents_bp.route('/<int:doc_id>/chunks', methods=['GET'])
def get_document_chunks(doc_id):
    """Récupère tous les chunks d'un document avec leurs questions."""
    doc = Document.query.get_or_404(doc_id)

    chunks = Chunk.query.filter_by(document_id=doc_id)\
        .order_by(Chunk.chunk_index).all()

    result = []
    for chunk in chunks:
        chunk_dict = chunk.to_dict()
        chunk_dict['questions'] = [q.to_dict() for q in chunk.questions]
        result.append(chunk_dict)

    return jsonify(result)
