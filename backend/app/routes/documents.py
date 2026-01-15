import os
import uuid
from flask import jsonify, request, current_app
from werkzeug.utils import secure_filename
from app.routes import documents_bp
from app.models import db, Document, Chunk
from app.services.processing import process_document_async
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


@documents_bp.route('/<int:doc_id>/progress', methods=['GET'])
def get_document_progress(doc_id):
    """Récupère la progression du traitement d'un document."""
    doc = Document.query.get_or_404(doc_id)

    # Calculer le pourcentage
    if doc.status == 'completed':
        percentage = 100
    elif doc.status == 'error':
        percentage = 0
    elif doc.progress_total > 0:
        # Pondération: extraction=5%, chunking=5%, embedding+questions=90%
        if doc.progress_stage == 'extraction':
            percentage = 2
        elif doc.progress_stage == 'chunking':
            percentage = 5
        else:
            percentage = 10 + int((doc.progress_current / doc.progress_total) * 90)
    else:
        percentage = 0

    return jsonify({
        'id': doc.id,
        'status': doc.status,
        'stage': doc.progress_stage,
        'current': doc.progress_current,
        'total': doc.progress_total,
        'percentage': percentage,
        'error_message': doc.error_message,
    })


@documents_bp.route('', methods=['POST'])
def upload_document():
    """Upload et lance le traitement d'un nouveau document."""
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
        status='processing',
        progress_stage='pending'
    )
    db.session.add(doc)
    db.session.commit()

    # Lancer le traitement en arrière-plan
    process_document_async(current_app._get_current_object(), doc.id, file_path)

    return jsonify(doc.to_dict()), 201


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
