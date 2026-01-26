from typing import List
from langchain.text_splitter import RecursiveCharacterTextSplitter
from app.config import Config


class ChunkingService:
    """Service pour découper le texte en chunks."""

    def __init__(self):
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=Config.CHUNK_SIZE,
            chunk_overlap=Config.CHUNK_OVERLAP,
            length_function=len,
            # Ne jamais couper au milieu d'un mot (pas de "" à la fin)
            separators=["\n\n", "\n", ". ", ", ", " "]
        )

    def split_text(self, text: str) -> List[dict]:
        """
        Découpe le texte en chunks avec métadonnées.

        Returns:
            List[dict]: Liste de {
                'content': str,
                'char_start': int,
                'char_end': int,
                'index': int
            }
        """
        chunks = self.splitter.split_text(text)

        result = []
        current_pos = 0

        for i, chunk_text in enumerate(chunks):
            # Trouver la position du chunk dans le texte original
            chunk_start = text.find(chunk_text, current_pos)
            if chunk_start == -1:
                chunk_start = current_pos

            chunk_end = chunk_start + len(chunk_text)

            result.append({
                'content': chunk_text,
                'char_start': chunk_start,
                'char_end': chunk_end,
                'index': i,
            })

            # Avancer la position pour le prochain chunk (avec overlap)
            current_pos = chunk_start + len(chunk_text) - Config.CHUNK_OVERLAP

        return result

    def split_with_pages(self, pages: List[str]) -> List[dict]:
        """
        Découpe le texte en chunks en conservant les références de pages.

        Args:
            pages: Liste du texte par page

        Returns:
            List[dict]: Chunks avec page_start et page_end
        """
        # Construire le texte complet avec markers de page
        page_boundaries = []
        current_pos = 0

        for i, page_text in enumerate(pages):
            page_boundaries.append({
                'page': i + 1,
                'start': current_pos,
                'end': current_pos + len(page_text)
            })
            current_pos += len(page_text) + 2  # +2 pour '\n\n'

        full_text = '\n\n'.join(pages)
        chunks = self.split_text(full_text)

        # Associer chaque chunk à ses pages
        for chunk in chunks:
            chunk_start = chunk['char_start']
            chunk_end = chunk['char_end']

            # Trouver page de début
            page_start = 1
            page_end = 1

            for boundary in page_boundaries:
                if boundary['start'] <= chunk_start < boundary['end']:
                    page_start = boundary['page']
                if boundary['start'] < chunk_end <= boundary['end']:
                    page_end = boundary['page']
                    break

            chunk['page_start'] = page_start
            chunk['page_end'] = page_end

        return chunks
