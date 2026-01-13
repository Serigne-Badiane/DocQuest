from typing import List
from sqlalchemy import text
from app.models import db, Chunk
from app.services.embedding import EmbeddingService
from app.services.llm import LLMService


class RAGService:
    """Service RAG (Retrieval-Augmented Generation) pour le chatbot."""

    def __init__(self):
        self.embedding_service = EmbeddingService()
        self.llm_service = LLMService()
        self.top_k = 5  # Nombre de chunks à récupérer

    def query(self, question: str, document_id: int) -> dict:
        """
        Répond à une question en utilisant le RAG.

        Args:
            question: Question de l'utilisateur
            document_id: ID du document à interroger

        Returns:
            dict: {
                'answer': str,
                'sources': List[dict]
            }
        """
        # 1. Générer l'embedding de la question
        question_embedding = self.embedding_service.embed_text(question)

        # 2. Rechercher les chunks les plus similaires
        relevant_chunks = self._search_similar_chunks(
            question_embedding,
            document_id
        )

        if not relevant_chunks:
            return {
                "answer": "Je n'ai pas trouvé d'information pertinente dans le document pour répondre à cette question.",
                "sources": []
            }

        # 3. Construire le contexte
        context = "\n\n---\n\n".join([
            chunk.content for chunk in relevant_chunks
        ])

        sources = [{
            "chunk_id": chunk.id,
            "page_start": chunk.page_start,
            "page_end": chunk.page_end,
            "preview": chunk.content[:200] + "..."
        } for chunk in relevant_chunks]

        # 4. Générer la réponse
        result = self.llm_service.generate_answer(question, context, sources)

        return result

    def _search_similar_chunks(
        self,
        query_embedding: List[float],
        document_id: int
    ) -> List[Chunk]:
        """
        Recherche les chunks les plus similaires via pgvector.

        Utilise la distance cosinus pour la similarité.
        """
        # Convertir l'embedding en format PostgreSQL
        embedding_str = "[" + ",".join(map(str, query_embedding)) + "]"

        # Requête avec pgvector (distance cosinus)
        sql = text("""
            SELECT id, content, chunk_index, page_start, page_end,
                   1 - (embedding <=> :embedding::vector) as similarity
            FROM chunks
            WHERE document_id = :doc_id
            AND embedding IS NOT NULL
            ORDER BY embedding <=> :embedding::vector
            LIMIT :limit
        """)

        result = db.session.execute(sql, {
            "embedding": embedding_str,
            "doc_id": document_id,
            "limit": self.top_k
        })

        chunk_ids = [row.id for row in result]

        # Récupérer les objets Chunk complets
        chunks = Chunk.query.filter(Chunk.id.in_(chunk_ids)).all()

        # Trier dans l'ordre de similarité
        chunk_map = {c.id: c for c in chunks}
        return [chunk_map[cid] for cid in chunk_ids if cid in chunk_map]

    def query_all_documents(self, question: str) -> dict:
        """
        Recherche dans tous les documents (mode recherche globale).
        """
        question_embedding = self.embedding_service.embed_text(question)
        embedding_str = "[" + ",".join(map(str, question_embedding)) + "]"

        sql = text("""
            SELECT c.id, c.content, c.document_id, c.page_start, c.page_end,
                   d.original_filename,
                   1 - (c.embedding <=> :embedding::vector) as similarity
            FROM chunks c
            JOIN documents d ON c.document_id = d.id
            WHERE c.embedding IS NOT NULL
            ORDER BY c.embedding <=> :embedding::vector
            LIMIT :limit
        """)

        result = db.session.execute(sql, {
            "embedding": embedding_str,
            "limit": self.top_k
        })

        rows = list(result)

        if not rows:
            return {
                "answer": "Aucun document n'a été trouvé.",
                "sources": []
            }

        context = "\n\n---\n\n".join([row.content for row in rows])

        sources = [{
            "chunk_id": row.id,
            "document_id": row.document_id,
            "document_name": row.original_filename,
            "page_start": row.page_start,
            "page_end": row.page_end,
            "similarity": float(row.similarity),
        } for row in rows]

        result = self.llm_service.generate_answer(question, context, sources)
        return result
