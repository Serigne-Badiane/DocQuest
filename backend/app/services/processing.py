import threading
import logging
from datetime import datetime
from flask import current_app

logger = logging.getLogger(__name__)


def process_document_async(app, doc_id: int, file_path: str):
    """
    Lance le traitement d'un document en arrière-plan.

    Args:
        app: Instance Flask (pour le contexte applicatif)
        doc_id: ID du document
        file_path: Chemin vers le fichier uploadé
    """
    thread = threading.Thread(
        target=_process_document_worker,
        args=(app, doc_id, file_path)
    )
    thread.daemon = True
    thread.start()
    logger.info(f"Document {doc_id}: traitement lancé en arrière-plan")


def _process_document_worker(app, doc_id: int, file_path: str):
    """Worker qui traite le document dans un thread séparé."""
    with app.app_context():
        from app.models import db, Document, Chunk, Question
        from app.services.document import DocumentService
        from app.services.chunking import ChunkingService
        from app.services.embedding import EmbeddingService
        from app.services.llm import LLMService
        from app.config import Config

        doc = Document.query.get(doc_id)
        if not doc:
            logger.error(f"Document {doc_id} non trouvé")
            return

        try:
            # === ÉTAPE 1: Extraction ===
            _update_progress(doc, 'extraction', 0, 1)

            doc_service = DocumentService()
            extraction = doc_service.extract_text(file_path)

            doc.title = extraction['metadata'].get('title') or doc.original_filename
            doc.author = extraction['metadata'].get('author')
            doc.page_count = extraction.get('page_count')
            db.session.commit()

            logger.info(f"Document {doc_id}: extraction terminée ({doc.page_count} pages)")

            # === ÉTAPE 2: Chunking ===
            _update_progress(doc, 'chunking', 0, 1)

            chunking_service = ChunkingService()
            if extraction.get('pages'):
                chunks_data = chunking_service.split_with_pages(extraction['pages'])
            else:
                chunks_data = chunking_service.split_text(extraction['text'])

            total_chunks = len(chunks_data)
            doc.progress_total = total_chunks
            db.session.commit()

            logger.info(f"Document {doc_id}: {total_chunks} chunks créés")

            # === ÉTAPE 3: Embedding + Questions pour chaque chunk ===
            embedding_service = EmbeddingService()
            llm_service = LLMService()

            # Sélectionner les chunks pour la génération de questions
            # On répartit uniformément pour couvrir tout le document
            max_questions = Config.MAX_QUESTIONS
            questions_per_chunk = Config.QUESTIONS_PER_CHUNK
            max_chunks_for_questions = max_questions // questions_per_chunk

            if total_chunks <= max_chunks_for_questions:
                question_chunk_indices = set(range(total_chunks))
            else:
                # Sélectionner les chunks les plus espacés pour couvrir le document
                step = total_chunks / max_chunks_for_questions
                question_chunk_indices = set(
                    int(i * step) for i in range(max_chunks_for_questions)
                )

            total_questions = 0

            for i, chunk_data in enumerate(chunks_data):
                _update_progress(doc, 'embedding', i + 1, total_chunks)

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
                try:
                    chunk.embedding = embedding_service.embed_text(chunk_data['content'])
                except Exception as e:
                    logger.warning(f"Document {doc_id}, chunk {i}: embedding échoué - {e}")

                db.session.add(chunk)
                db.session.flush()

                # Générer les questions seulement pour les chunks sélectionnés
                if i in question_chunk_indices and total_questions < max_questions:
                    _update_progress(doc, 'questions', i + 1, total_chunks)

                    try:
                        questions = llm_service.generate_questions(chunk_data['content'])
                        logger.info(f"Document {doc_id}, chunk {i+1}/{total_chunks}: {len(questions)} questions générées")

                        for q_data in questions:
                            if total_questions >= max_questions:
                                break
                            question = Question(
                                chunk_id=chunk.id,
                                content=q_data['content'],
                                question_type=q_data.get('question_type'),
                                difficulty=q_data.get('difficulty'),
                                order_index=q_data.get('order_index', 0),
                            )
                            db.session.add(question)
                            total_questions += 1
                    except Exception as e:
                        logger.warning(f"Document {doc_id}, chunk {i}: génération questions échouée - {e}")

                db.session.commit()

            logger.info(f"Document {doc_id}: {total_questions} questions générées au total")

            # === ÉTAPE 4: Analyse orthographique ===
            _update_progress(doc, 'spelling', 0, 1)

            try:
                from app.services.spelling import SpellingService
                spelling_service = SpellingService()
                spelling_result = spelling_service.check_document(doc_id, enhance_with_llm=False)

                # Stocker le résultat en cache dans le document
                import json
                doc.spelling_cache = json.dumps(spelling_result)
                doc.spelling_error_count = spelling_result.get('total_errors', 0)
                db.session.commit()

                logger.info(f"Document {doc_id}: analyse orthographique terminée ({spelling_result.get('total_errors', 0)} erreurs)")
            except Exception as e:
                logger.warning(f"Document {doc_id}: analyse orthographique échouée - {e}")

            # === TERMINÉ ===
            doc.status = 'completed'
            doc.processed_at = datetime.utcnow()
            doc.progress_stage = 'completed'
            db.session.commit()

            logger.info(f"Document {doc_id}: traitement terminé avec succès")

        except Exception as e:
            logger.error(f"Document {doc_id}: erreur - {e}")
            doc.status = 'error'
            doc.error_message = str(e)
            db.session.commit()


def _update_progress(doc, stage: str, current: int, total: int):
    """Met à jour la progression du document."""
    from app.models import db

    doc.progress_stage = stage
    doc.progress_current = current
    doc.progress_total = total
    db.session.commit()
