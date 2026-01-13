import os
from typing import Optional
from pypdf import PdfReader
from docx import Document as DocxDocument


class DocumentService:
    """Service pour l'extraction de texte depuis PDF et DOCX."""

    @staticmethod
    def extract_text(file_path: str) -> dict:
        """
        Extrait le texte d'un fichier PDF ou DOCX.

        Returns:
            dict: {
                'text': str,
                'page_count': int,
                'metadata': dict
            }
        """
        ext = os.path.splitext(file_path)[1].lower()

        if ext == '.pdf':
            return DocumentService._extract_from_pdf(file_path)
        elif ext == '.docx':
            return DocumentService._extract_from_docx(file_path)
        else:
            raise ValueError(f"Format non supporté: {ext}")

    @staticmethod
    def _extract_from_pdf(file_path: str) -> dict:
        """Extrait le texte d'un fichier PDF."""
        reader = PdfReader(file_path)

        pages_text = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                pages_text.append(text)

        # Métadonnées PDF
        metadata = {}
        if reader.metadata:
            metadata = {
                'title': reader.metadata.get('/Title'),
                'author': reader.metadata.get('/Author'),
                'subject': reader.metadata.get('/Subject'),
            }

        return {
            'text': '\n\n'.join(pages_text),
            'pages': pages_text,
            'page_count': len(reader.pages),
            'metadata': metadata,
        }

    @staticmethod
    def _extract_from_docx(file_path: str) -> dict:
        """Extrait le texte d'un fichier DOCX."""
        doc = DocxDocument(file_path)

        paragraphs = []
        for para in doc.paragraphs:
            if para.text.strip():
                paragraphs.append(para.text)

        # Métadonnées DOCX
        metadata = {}
        core_props = doc.core_properties
        if core_props:
            metadata = {
                'title': core_props.title,
                'author': core_props.author,
                'subject': core_props.subject,
            }

        return {
            'text': '\n\n'.join(paragraphs),
            'pages': None,  # DOCX n'a pas de notion de pages
            'page_count': None,
            'metadata': metadata,
        }

    @staticmethod
    def get_file_info(file_path: str) -> dict:
        """Récupère les informations de base d'un fichier."""
        stat = os.stat(file_path)
        return {
            'size': stat.st_size,
            'extension': os.path.splitext(file_path)[1].lower().lstrip('.'),
        }
