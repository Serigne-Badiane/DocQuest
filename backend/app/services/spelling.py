import requests
from typing import List, Dict, Any, Optional
from app.config import Config
from app.models.chunk import Chunk
from app.services.llm import LLMService


class SpellingService:
    """Service de correction orthographique hybride (LanguageTool + LLM)."""

    # Règles à ignorer (faux positifs fréquents)
    IGNORED_RULES = {
        'WHITESPACE_RULE',           # Erreurs d'espaces multiples
        'DOUBLE_PUNCTUATION',        # Double ponctuation (souvent du formatage PDF)
        'COMMA_PARENTHESIS_WHITESPACE',  # Espaces autour des parenthèses
        'UNPAIRED_BRACKETS',         # Parenthèses non appariées (découpage)
        'SENTENCE_WHITESPACE',       # Espaces en début/fin de phrase
        'MORPHOLOGY_MISSING_SPACE',  # Espace manquant détecté à tort
        'FR_SPELLING_RULE',          # Certains mots techniques mal reconnus
        'HUNSPELL_RULE',             # Règle hunspell (souvent des fragments)
        'MORFOLOGIK_RULE_FR_FR',     # Mots inconnus (souvent des fragments ou termes techniques)
    }

    # Catégories à ignorer entièrement
    IGNORED_CATEGORIES = {
        'TYPOGRAPHY',                # Typographie (espaces, tirets, etc.)
    }

    def __init__(self):
        self.languagetool_url = Config.LANGUAGETOOL_URL
        self.llm_service = LLMService()

    def check_document(self, document_id: int, enhance_with_llm: bool = True) -> Dict[str, Any]:
        """
        Vérifie l'orthographe d'un document complet.

        Args:
            document_id: ID du document
            enhance_with_llm: Si True, enrichit les suggestions avec le LLM

        Returns:
            Dict contenant les erreurs trouvées
        """
        chunks = Chunk.query.filter_by(document_id=document_id).order_by(Chunk.chunk_index).all()

        all_errors = []
        error_id = 0

        for chunk in chunks:
            chunk_errors = self._check_text(chunk.content, chunk.id, chunk.page_start)

            for error in chunk_errors:
                error['id'] = error_id
                error_id += 1

                # Enrichir avec LLM si demandé
                if enhance_with_llm and error.get('suggestions'):
                    llm_suggestion = self._get_llm_suggestion(
                        error['context'],
                        error['original'],
                        error['suggestions'][0] if error['suggestions'] else None
                    )
                    if llm_suggestion:
                        error['llm_suggestion'] = llm_suggestion

                all_errors.append(error)

        return {
            "document_id": document_id,
            "errors": all_errors,
            "total_errors": len(all_errors),
            "by_type": self._group_by_type(all_errors)
        }

    def _check_text(self, text: str, chunk_id: int, page: Optional[int]) -> List[Dict[str, Any]]:
        """
        Vérifie l'orthographe d'un texte via LanguageTool.
        """
        try:
            response = requests.post(
                f"{self.languagetool_url}/v2/check",
                data={
                    "text": text,
                    "language": "fr",
                    "enabledOnly": "false"
                },
                timeout=30
            )
            response.raise_for_status()
            result = response.json()

            errors = []
            for match in result.get("matches", []):
                rule_id = match.get("rule", {}).get("id", "UNKNOWN")
                category_id = match.get("rule", {}).get("category", {}).get("id", "")
                category_name = match.get("rule", {}).get("category", {}).get("name", "Autre")

                # Filtrer les règles ignorées
                if rule_id in self.IGNORED_RULES:
                    continue

                # Filtrer les catégories ignorées
                if category_id in self.IGNORED_CATEGORIES or category_name in self.IGNORED_CATEGORIES:
                    continue

                # Extraire le contexte (phrase entière)
                context = match.get("context", {})
                context_text = context.get("text", "")
                offset = context.get("offset", 0)
                length = context.get("length", 0)

                # Extraire le mot erroné
                original = text[match["offset"]:match["offset"] + match["length"]]

                # Filtrer les faux positifs liés au découpage
                if self._is_chunk_boundary_error(original, text, match["offset"]):
                    continue

                # Filtrer les erreurs sur espaces seuls ou caractères spéciaux
                if self._is_whitespace_error(original):
                    continue

                # Filtrer les mots artificiellement coupés par un espace
                if self._is_split_word_error(original, text, match["offset"]):
                    continue

                # Filtrer les mots composés avec tiret mal découpés (ping-pong, etc.)
                if self._is_compound_word_error(original, text, match["offset"]):
                    continue

                # Extraire les suggestions
                suggestions = [r["value"] for r in match.get("replacements", [])[:5]]

                errors.append({
                    "chunk_id": chunk_id,
                    "page": page,
                    "offset": match["offset"],
                    "length": match["length"],
                    "original": original,
                    "message": match.get("message", ""),
                    "rule_id": rule_id,
                    "rule_description": match.get("rule", {}).get("description", ""),
                    "category": category_name,
                    "suggestions": suggestions,
                    "context": context_text,
                    "context_offset": offset,
                    "context_length": length
                })

            return errors

        except requests.RequestException as e:
            print(f"Erreur LanguageTool: {e}")
            return []

    def _get_llm_suggestion(self, context: str, error: str, base_suggestion: Optional[str]) -> Optional[str]:
        """
        Utilise le LLM pour générer une suggestion contextuelle.
        """
        try:
            prompt = f"""Dans le contexte d'un rapport de stage, corrige l'erreur suivante.

Phrase: "{context}"
Mot erroné: "{error}"
Suggestion de base: "{base_suggestion or 'aucune'}"

Donne uniquement le mot ou l'expression corrigée, sans explication. Si la suggestion de base est correcte, réponds juste avec cette suggestion."""

            response = self.llm_service._call_ollama(prompt)
            # Nettoyer la réponse
            suggestion = response.strip().strip('"').strip("'")
            # Limiter à 100 caractères max
            if len(suggestion) <= 100:
                return suggestion
            return None

        except Exception as e:
            print(f"Erreur LLM suggestion: {e}")
            return None

    def _is_chunk_boundary_error(self, original: str, text: str, offset: int) -> bool:
        """
        Détecte si l'erreur est due au découpage du texte en chunks.
        Un mot coupé au début ou à la fin d'un chunk génère des faux positifs.
        """
        # Si l'erreur est au tout début du texte (mot coupé du chunk précédent)
        if offset < 3:
            # Vérifie si ça commence par une minuscule (milieu de mot probable)
            if original and original[0].islower() and not text[:offset].strip():
                return True

        # Si l'erreur est à la toute fin du texte (mot coupé pour le chunk suivant)
        if offset + len(original) > len(text) - 3:
            # Vérifie si le texte se termine sans ponctuation finale
            remaining = text[offset + len(original):].strip()
            if not remaining or (original and original[-1].isalpha()):
                # Possiblement un mot coupé
                return True

        # Mot très court qui pourrait être un fragment
        if len(original) <= 2 and original.isalpha():
            return True

        return False

    def _is_split_word_error(self, original: str, text: str, offset: int) -> bool:
        """
        Détecte si l'erreur est due à un mot artificiellement coupé par un espace.
        Exemple: "acqui sition" au lieu de "acquisition"
        """
        # Fragment court suivi d'un espace puis d'un autre fragment
        if len(original) <= 6 and original.isalpha():
            # Vérifie si c'est suivi d'un espace + lettres (mot coupé)
            end_pos = offset + len(original)
            if end_pos < len(text) - 1:
                after = text[end_pos:end_pos + 10]
                if after.startswith(' ') and len(after) > 1 and after[1].islower():
                    return True

            # Vérifie si c'est précédé d'un espace + lettres (deuxième partie d'un mot coupé)
            if offset > 1:
                before = text[max(0, offset - 10):offset]
                if before.endswith(' ') and len(before) > 1 and before[-2].isalpha():
                    return True

        # Détection de pattern "mot espace fragment" où le fragment est court
        if ' ' in original:
            parts = original.split(' ')
            # Si une des parties est très courte (1-4 caractères), c'est suspect
            if any(len(p) <= 4 and p.isalpha() for p in parts if p):
                return True

        return False

    def _is_compound_word_error(self, original: str, text: str, offset: int) -> bool:
        """
        Détecte si l'erreur concerne un mot composé avec tiret qui a été mal découpé.
        Exemple: "ping-pong" coupé en "ping-" et "pong" ou "ping" "-pong"
        """
        # Fragment qui se termine par un tiret (première partie d'un mot composé)
        if original.endswith('-') and len(original) > 1:
            return True

        # Fragment qui commence par un tiret (deuxième partie d'un mot composé)
        if original.startswith('-') and len(original) > 1:
            return True

        # Vérifie le contexte autour pour détecter un tiret
        # Cas: le mot erroné est juste après un tiret
        if offset > 0:
            char_before = text[offset - 1] if offset > 0 else ''
            if char_before == '-':
                return True

        # Cas: le mot erroné est juste avant un tiret
        end_pos = offset + len(original)
        if end_pos < len(text):
            char_after = text[end_pos] if end_pos < len(text) else ''
            if char_after == '-':
                return True

        # Mot court qui ressemble à une partie de mot composé (ping, pong, etc.)
        if len(original) <= 5 and original.isalpha():
            # Vérifie si entouré de tirets dans le contexte
            start = max(0, offset - 1)
            end = min(len(text), offset + len(original) + 1)
            context = text[start:end]
            if '-' in context:
                return True

        return False

    def _is_whitespace_error(self, original: str) -> bool:
        """
        Filtre les erreurs liées uniquement aux espaces ou caractères spéciaux.
        """
        # Erreur uniquement composée d'espaces
        if original.isspace() or not original.strip():
            return True

        # Erreur composée uniquement de ponctuation/caractères spéciaux
        if all(not c.isalnum() for c in original):
            return True

        # Espaces multiples
        if '  ' in original:
            return True

        return False

    def _group_by_type(self, errors: List[Dict[str, Any]]) -> Dict[str, int]:
        """
        Groupe les erreurs par catégorie.
        """
        by_type = {}
        for error in errors:
            category = error.get("category", "Autre")
            by_type[category] = by_type.get(category, 0) + 1
        return by_type

    def check_health(self) -> bool:
        """
        Vérifie si LanguageTool est disponible.
        """
        try:
            response = requests.get(
                f"{self.languagetool_url}/v2/languages",
                timeout=5
            )
            return response.status_code == 200
        except requests.RequestException:
            return False
