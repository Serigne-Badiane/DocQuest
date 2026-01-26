from typing import List
import requests
import json
from app.config import Config


class LLMService:
    """Service pour interagir avec le LLM via Ollama."""

    def __init__(self):
        self.base_url = Config.OLLAMA_BASE_URL
        self.model = Config.LLM_MODEL
        self.questions_per_chunk = Config.QUESTIONS_PER_CHUNK

    def generate_questions(self, text: str) -> List[dict]:
        """
        Génère des questions que le jury pourrait poser lors d'une soutenance.

        Returns:
            List[dict]: Liste de questions avec type et difficulté
        """
        prompt = f"""Tu es un coach qui aide un étudiant à préparer sa soutenance de stage.
Analyse le texte suivant extrait de son rapport et génère exactement {self.questions_per_chunk} questions que le jury pourrait lui poser.

Les questions doivent être:
- Orientées vers l'explication et la justification des choix
- Centrées sur le "pourquoi" et le "comment" plutôt que le "quoi"
- Représentatives des vraies questions de soutenance (techniques, méthodologiques, réflexives)

Types de questions à varier:
- Justification: "Pourquoi avez-vous choisi cette approche ?"
- Approfondissement: "Pouvez-vous expliquer plus en détail comment... ?"
- Réflexion: "Avec du recul, que feriez-vous différemment ?"
- Technique: "Comment fonctionne concrètement... ?"

Texte à analyser:
---
{text}
---

Réponds UNIQUEMENT avec un JSON valide (sans texte avant ou après) au format:
[
  {{
    "content": "La question ici ?",
    "type": "justification|approfondissement|reflexion|technique",
    "difficulty": "easy|medium|hard"
  }}
]
"""

        response = self._call_ollama(prompt)
        return self._parse_questions_response(response)

    def generate_answer(self, question: str, context: str, sources: List[dict]) -> dict:
        """
        Génère une réponse à une question basée sur le contexte (RAG).

        Args:
            question: Question de l'utilisateur
            context: Texte des chunks pertinents
            sources: Métadonnées des sources (pages, etc.)

        Returns:
            dict: Réponse avec citations
        """
        source_refs = ", ".join([
            f"page {s.get('page_start', '?')}" for s in sources
        ])

        prompt = f"""Tu es un assistant qui répond aux questions sur un rapport de stage.
Réponds UNIQUEMENT en te basant sur le contexte fourni. Si l'information n'est pas dans le contexte, dis-le clairement.

Contexte (extrait du rapport):
---
{context}
---

Sources: {source_refs}

Question: {question}

Réponds de manière concise et précise. Cite les pages sources quand c'est pertinent."""

        response = self._call_ollama(prompt)

        return {
            "answer": response,
            "sources": sources
        }

    def _call_ollama(self, prompt: str) -> str:
        """Appelle l'API Ollama pour générer une réponse."""
        response = requests.post(
            f"{self.base_url}/api/generate",
            json={
                "model": self.model,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.7,
                    "num_predict": 2048,
                }
            },
            timeout=300  # 5 minutes pour les gros modèles
        )
        response.raise_for_status()

        return response.json()["response"]

    def _parse_questions_response(self, response: str) -> List[dict]:
        """Parse la réponse JSON du LLM."""
        # Nettoyer la réponse (enlever markdown code blocks si présents)
        cleaned = response.strip()
        if cleaned.startswith("```"):
            lines = cleaned.split("\n")
            cleaned = "\n".join(lines[1:-1])

        try:
            questions = json.loads(cleaned)
            # Valider et normaliser
            valid_questions = []
            for i, q in enumerate(questions):
                if isinstance(q, dict) and "content" in q:
                    valid_questions.append({
                        "content": q["content"],
                        "question_type": q.get("type", "comprehension"),
                        "difficulty": q.get("difficulty", "medium"),
                        "order_index": i
                    })
            return valid_questions
        except json.JSONDecodeError:
            # Fallback: extraire les questions du texte brut
            return self._extract_questions_fallback(response)

    def _extract_questions_fallback(self, text: str) -> List[dict]:
        """Extraction de secours si le JSON est invalide."""
        questions = []
        lines = text.split("\n")

        for i, line in enumerate(lines):
            line = line.strip()
            # Chercher des lignes qui ressemblent à des questions
            if line.endswith("?") and len(line) > 10:
                # Nettoyer les préfixes comme "1.", "-", "*"
                clean = line.lstrip("0123456789.-*) ")
                questions.append({
                    "content": clean,
                    "question_type": "comprehension",
                    "difficulty": "medium",
                    "order_index": len(questions)
                })

        return questions[:self.questions_per_chunk]

    def check_model_available(self) -> bool:
        """Vérifie si le modèle LLM est disponible."""
        try:
            response = requests.get(
                f"{self.base_url}/api/tags",
                timeout=10
            )
            response.raise_for_status()

            models = response.json().get("models", [])
            model_names = [m["name"] for m in models]

            return self.model in model_names or f"{self.model}:latest" in model_names
        except requests.RequestException:
            return False
