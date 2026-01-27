import re
from collections import Counter
from typing import List, Dict, Any
from app.models.document import Document
from app.models.chunk import Chunk


class AnalysisService:
    """Service d'analyse de qualité des rapports de stage."""

    # Seuils pour le score de qualité
    MIN_PAGES = 15
    IDEAL_PAGES = 30
    MAX_PAGES = 60

    # Patterns pour la détection
    ACRONYM_PATTERN = re.compile(r'\b[A-Z]{2,6}\b')
    JARGON_INDICATORS = ['framework', 'api', 'backend', 'frontend', 'database',
                         'serveur', 'client', 'protocole', 'algorithme', 'interface']

    def analyze_document(self, document_id: int) -> Dict[str, Any]:
        """
        Analyse complète d'un document.

        Returns:
            Dict contenant: quality_score, themes, jargon, structure
        """
        document = Document.query.get(document_id)
        if not document:
            return None

        chunks = Chunk.query.filter_by(document_id=document_id).all()
        full_text = " ".join([c.content for c in chunks])

        return {
            "quality": self._analyze_quality(document, chunks, full_text),
            "themes": self._analyze_themes(chunks),
            "jargon": self._detect_jargon(full_text),
            "structure": self._analyze_structure(chunks),
            "stats": self._compute_stats(document, chunks, full_text),
            "tips": self._generate_tips(document, chunks, full_text)
        }

    def _analyze_quality(self, document: Document, chunks: List[Chunk], full_text: str) -> Dict[str, Any]:
        """
        Calcule un score de qualité de 0 à 100%.

        Critères:
        - Longueur appropriée (15%)
        - Diversité du vocabulaire (20%)
        - Équilibre des sections (20%)
        - Absence de répétitions excessives (15%)
        - Présence de termes techniques (10%)
        - Orthographe (20%)
        """
        scores = {}

        # 1. Longueur (20%)
        page_count = document.page_count or len(chunks) // 3
        if page_count < self.MIN_PAGES:
            length_score = (page_count / self.MIN_PAGES) * 100
        elif page_count <= self.IDEAL_PAGES:
            length_score = 100
        elif page_count <= self.MAX_PAGES:
            length_score = 100 - ((page_count - self.IDEAL_PAGES) / (self.MAX_PAGES - self.IDEAL_PAGES)) * 30
        else:
            length_score = 50
        scores["length"] = min(100, max(0, length_score))

        # 2. Diversité du vocabulaire (25%)
        words = re.findall(r'\b\w+\b', full_text.lower())
        if len(words) > 0:
            unique_ratio = len(set(words)) / len(words)
            # Un ratio de 0.15-0.25 est typique pour un bon texte
            vocab_score = min(100, (unique_ratio / 0.20) * 100)
        else:
            vocab_score = 0
        scores["vocabulary"] = vocab_score

        # 3. Équilibre des sections (25%)
        if len(chunks) > 1:
            chunk_lengths = [len(c.content) for c in chunks]
            avg_length = sum(chunk_lengths) / len(chunk_lengths)
            variance = sum((l - avg_length) ** 2 for l in chunk_lengths) / len(chunk_lengths)
            std_dev = variance ** 0.5
            cv = std_dev / avg_length if avg_length > 0 else 1  # Coefficient de variation
            # CV < 0.5 = bien équilibré
            balance_score = max(0, 100 - (cv * 100))
        else:
            balance_score = 50
        scores["balance"] = balance_score

        # 4. Absence de répétitions (15%)
        word_counts = Counter(words)
        if len(words) > 0:
            # Mots très répétés (>1% du texte, hors mots courants)
            common_words = {'le', 'la', 'les', 'de', 'du', 'des', 'un', 'une', 'et', 'en',
                          'à', 'au', 'aux', 'ce', 'cette', 'ces', 'qui', 'que', 'quoi',
                          'pour', 'par', 'sur', 'dans', 'avec', 'est', 'sont', 'a', 'ont',
                          'je', 'nous', 'il', 'elle', 'ils', 'elles', 'mon', 'ma', 'mes',
                          'son', 'sa', 'ses', 'notre', 'nos', 'leur', 'leurs', 'été', 'être',
                          'avoir', 'fait', 'faire', 'plus', 'aussi', 'comme', 'mais', 'ou'}
            threshold = len(words) * 0.01
            repetitions = sum(1 for word, count in word_counts.items()
                            if count > threshold and word not in common_words and len(word) > 3)
            repetition_score = max(0, 100 - (repetitions * 10))
        else:
            repetition_score = 50
        scores["repetition"] = repetition_score

        # 5. Termes techniques (15%)
        technical_count = sum(1 for word in words if word in self.JARGON_INDICATORS)
        acronym_count = len(self.ACRONYM_PATTERN.findall(full_text))
        technical_density = (technical_count + acronym_count) / max(1, len(words) / 100)
        # Entre 5 et 20 termes techniques pour 100 mots = idéal
        if technical_density < 5:
            tech_score = (technical_density / 5) * 100
        elif technical_density <= 20:
            tech_score = 100
        else:
            tech_score = max(50, 100 - (technical_density - 20) * 2)
        scores["technical"] = tech_score

        # 6. Orthographe (20%) - basé sur le nombre d'erreurs détectées
        spelling_error_count = document.spelling_error_count or 0
        word_count = len(words)
        if word_count > 0:
            # Ratio d'erreurs pour 1000 mots
            error_rate = (spelling_error_count / word_count) * 1000
            # 0 erreur/1000 mots = 100%, 10+ erreurs/1000 mots = 0%
            spelling_score = max(0, min(100, 100 - (error_rate * 10)))
        else:
            spelling_score = 100
        scores["spelling"] = spelling_score

        # Score global pondéré
        total_score = (
            scores["length"] * 0.15 +
            scores["vocabulary"] * 0.20 +
            scores["balance"] * 0.20 +
            scores["repetition"] * 0.15 +
            scores["technical"] * 0.10 +
            scores["spelling"] * 0.20
        )

        # Météo basée sur le score
        if total_score >= 75:
            weather = "sunny"
            weather_label = "Excellent"
        elif total_score >= 50:
            weather = "cloudy"
            weather_label = "Correct"
        else:
            weather = "rainy"
            weather_label = "À améliorer"

        return {
            "score": round(total_score, 1),
            "weather": weather,
            "weather_label": weather_label,
            "details": {k: round(v, 1) for k, v in scores.items()}
        }

    def _analyze_themes(self, chunks: List[Chunk]) -> List[Dict[str, Any]]:
        """
        Analyse la distribution thématique des chunks.
        Utilise une approche simple basée sur les mots-clés.
        """
        theme_keywords = {
            "Introduction & Contexte": ["introduction", "contexte", "entreprise", "présentation", "mission", "objectif"],
            "Méthodologie": ["méthode", "méthodologie", "approche", "démarche", "processus", "étapes"],
            "Réalisation Technique": ["développement", "implémentation", "code", "technique", "solution", "architecture"],
            "Résultats & Tests": ["résultat", "test", "validation", "performance", "mesure", "évaluation"],
            "Conclusion & Perspectives": ["conclusion", "bilan", "perspective", "futur", "amélioration", "suite"]
        }

        theme_counts = {theme: 0 for theme in theme_keywords}

        for chunk in chunks:
            content_lower = chunk.content.lower()
            for theme, keywords in theme_keywords.items():
                for keyword in keywords:
                    if keyword in content_lower:
                        theme_counts[theme] += 1
                        break

        total = sum(theme_counts.values()) or 1
        themes = [
            {"name": theme, "count": count, "percentage": round((count / total) * 100, 1)}
            for theme, count in theme_counts.items()
            if count > 0
        ]

        # Trier par pourcentage décroissant
        themes.sort(key=lambda x: x["percentage"], reverse=True)
        return themes

    def _detect_jargon(self, full_text: str) -> Dict[str, Any]:
        """
        Détecte les acronymes et termes techniques NON EXPLIQUÉS dans le document.
        Un acronyme est considéré comme expliqué s'il est suivi de sa définition entre parenthèses
        ou précédé d'une définition.
        """
        # Acronymes
        acronyms = self.ACRONYM_PATTERN.findall(full_text)
        acronym_counts = Counter(acronyms)

        # Filtrer les acronymes communs non techniques
        common_non_tech = {'ET', 'OU', 'SI', 'CE', 'IL', 'UN', 'DE', 'LA', 'LE', 'EN', 'AU',
                          'PDF', 'URL', 'USB', 'FAQ', 'OK', 'TV', 'CD', 'DVD'}

        # Détecter les acronymes expliqués
        # Pattern: "mot mot (ACRONYME)" ou "ACRONYME (mot mot)"
        explained_pattern = re.compile(
            r'([A-Z][a-zéèêëàâäùûüôöîï]+(?:\s+[A-Z]?[a-zéèêëàâäùûüôöîï]+){1,5})\s*\(([A-Z]{2,6})\)|'
            r'([A-Z]{2,6})\s*\(([A-Z][a-zéèêëàâäùûüôöîï]+(?:\s+[a-zéèêëàâäùûüôöîï]+){1,5})\)|'
            r'([A-Z]{2,6})\s*,\s*(?:ou|soit|c\'est-à-dire)\s+[A-Z]?[a-zéèêëàâäùûüôöîï]+'
        )
        explained_matches = explained_pattern.findall(full_text)
        explained_acronyms = set()
        for match in explained_matches:
            for group in match:
                if group and re.match(r'^[A-Z]{2,6}$', group):
                    explained_acronyms.add(group)

        # Séparer les acronymes expliqués et non expliqués
        unexplained_acronyms = []
        explained_list = []

        for acr, count in acronym_counts.most_common(30):
            if acr in common_non_tech:
                continue
            if acr in explained_acronyms:
                explained_list.append({"term": acr, "count": count, "status": "explained"})
            else:
                unexplained_acronyms.append({"term": acr, "count": count, "status": "unexplained"})

        # Termes techniques (mots anglais ou techniques)
        tech_pattern = re.compile(r'\b(?:' + '|'.join(self.JARGON_INDICATORS) + r')\w*\b', re.IGNORECASE)
        tech_terms = tech_pattern.findall(full_text)
        tech_counts = Counter([t.lower() for t in tech_terms])

        return {
            "unexplained_acronyms": unexplained_acronyms[:10],
            "explained_acronyms": explained_list[:10],
            "technical_terms": [{"term": term, "count": count} for term, count in tech_counts.most_common(10)],
            "total_unexplained": len(unexplained_acronyms),
            "total_explained": len(explained_list),
            "total_technical": len(tech_counts),
            # Garder l'ancienne structure pour compatibilité
            "acronyms": unexplained_acronyms[:10],
            "total_acronyms": len(unexplained_acronyms)
        }

    def _analyze_structure(self, chunks: List[Chunk]) -> Dict[str, Any]:
        """
        Analyse l'équilibre de la structure du document.
        """
        if not chunks:
            return {"balanced": False, "sections": [], "recommendation": "Document vide"}

        # Regrouper les chunks par page
        pages = {}
        for chunk in chunks:
            page = chunk.page_start or 0
            if page not in pages:
                pages[page] = 0
            pages[page] += len(chunk.content)

        # Calculer la distribution
        total_chars = sum(pages.values())
        sections = []

        # Diviser en 5 parties égales (intro, début, milieu, fin, conclusion)
        section_names = ["Début", "1er tiers", "Milieu", "2ème tiers", "Fin"]
        pages_list = sorted(pages.keys())
        section_size = max(1, len(pages_list) // 5)

        for i, name in enumerate(section_names):
            start = i * section_size
            end = start + section_size if i < 4 else len(pages_list)
            section_pages = pages_list[start:end]
            section_chars = sum(pages.get(p, 0) for p in section_pages)
            percentage = (section_chars / total_chars * 100) if total_chars > 0 else 0
            sections.append({
                "name": name,
                "percentage": round(percentage, 1),
                "pages": len(section_pages)
            })

        # Vérifier l'équilibre
        percentages = [s["percentage"] for s in sections]
        avg = 20  # Idéalement 20% chacun
        max_deviation = max(abs(p - avg) for p in percentages)
        balanced = max_deviation < 15  # Moins de 15% d'écart = équilibré

        recommendation = ""
        if not balanced:
            heavy = max(sections, key=lambda x: x["percentage"])
            light = min(sections, key=lambda x: x["percentage"])
            if heavy["percentage"] > 30:
                recommendation = f"La section '{heavy['name']}' semble trop longue ({heavy['percentage']}%)"
            elif light["percentage"] < 10:
                recommendation = f"La section '{light['name']}' semble trop courte ({light['percentage']}%)"

        return {
            "balanced": balanced,
            "sections": sections,
            "recommendation": recommendation
        }

    def _compute_stats(self, document: Document, chunks: List[Chunk], full_text: str) -> Dict[str, Any]:
        """
        Calcule des statistiques utiles sur le document.
        """
        words = re.findall(r'\b\w+\b', full_text)
        sentences = re.split(r'[.!?]+', full_text)
        sentences = [s.strip() for s in sentences if s.strip()]

        word_count = len(words)
        char_count = len(full_text)
        sentence_count = len(sentences)
        paragraph_count = full_text.count('\n\n') + 1

        # Temps de lecture (250 mots/minute en moyenne)
        reading_time = max(1, round(word_count / 250))

        # Complexité des phrases (mots par phrase)
        avg_words_per_sentence = round(word_count / max(1, sentence_count), 1)

        # Mots uniques
        unique_words = len(set(word.lower() for word in words))

        return {
            "word_count": word_count,
            "char_count": char_count,
            "sentence_count": sentence_count,
            "paragraph_count": paragraph_count,
            "page_count": document.page_count or len(chunks) // 3,
            "reading_time_minutes": reading_time,
            "avg_words_per_sentence": avg_words_per_sentence,
            "unique_words": unique_words,
            "vocabulary_richness": round((unique_words / max(1, word_count)) * 100, 1)
        }

    def _generate_tips(self, document: Document, chunks: List[Chunk], full_text: str) -> List[Dict[str, Any]]:
        """
        Génère des conseils personnalisés basés sur l'analyse.
        """
        tips = []

        # Vérifier la longueur
        page_count = document.page_count or len(chunks) // 3
        if page_count < self.MIN_PAGES:
            tips.append({
                "type": "warning",
                "title": "Rapport trop court",
                "message": f"Votre rapport fait {page_count} pages. Un rapport de stage devrait idéalement faire entre {self.MIN_PAGES} et {self.IDEAL_PAGES} pages."
            })
        elif page_count > self.MAX_PAGES:
            tips.append({
                "type": "info",
                "title": "Rapport volumineux",
                "message": f"Votre rapport fait {page_count} pages. Assurez-vous que tout le contenu est pertinent et évitez les répétitions."
            })

        # Vérifier les acronymes non expliqués
        jargon = self._detect_jargon(full_text)
        if jargon["total_unexplained"] > 0:
            unexplained = [a["term"] for a in jargon["unexplained_acronyms"][:5]]
            tips.append({
                "type": "warning",
                "title": "Acronymes non définis",
                "message": f"{jargon['total_unexplained']} acronyme(s) semblent ne pas être expliqués : {', '.join(unexplained)}. Pensez à définir chaque acronyme lors de sa première utilisation."
            })

        # Vérifier les phrases trop longues
        sentences = re.split(r'[.!?]+', full_text)
        words = re.findall(r'\b\w+\b', full_text)
        avg_sentence_length = len(words) / max(1, len([s for s in sentences if s.strip()]))
        if avg_sentence_length > 25:
            tips.append({
                "type": "info",
                "title": "Phrases longues",
                "message": f"Vos phrases font en moyenne {round(avg_sentence_length)} mots. Essayez de varier avec des phrases plus courtes pour améliorer la lisibilité."
            })

        # Vérifier la diversité du vocabulaire
        unique_ratio = len(set(word.lower() for word in words)) / max(1, len(words))
        if unique_ratio < 0.15:
            tips.append({
                "type": "info",
                "title": "Vocabulaire répétitif",
                "message": "Votre texte utilise un vocabulaire assez répétitif. Essayez d'utiliser des synonymes pour enrichir votre rapport."
            })

        # Conseils positifs si tout va bien
        if len(tips) == 0:
            tips.append({
                "type": "success",
                "title": "Bon travail !",
                "message": "Votre rapport semble bien structuré. Continuez à peaufiner les détails et préparez-vous pour les questions du jury."
            })

        return tips
