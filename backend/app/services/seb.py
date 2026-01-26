from typing import List, Dict, Any
from app.services.llm import LLMService
from app.services.rag import RAGService
from app.models.document import Document


# Critères d'évaluation de soutenance (intégrés dans le code)
EVALUATION_CRITERIA = """
## Critères d'évaluation d'une soutenance de stage

### 1. Présentation du contexte (20%)
- Clarté de la présentation de l'entreprise et son secteur d'activité
- Description précise de la mission et des objectifs du stage
- Compréhension du contexte organisationnel et technique

### 2. Qualité technique du travail (30%)
- Maîtrise des technologies et outils utilisés
- Pertinence des choix techniques et méthodologiques
- Capacité à expliquer et justifier les décisions techniques
- Résolution de problèmes et démarche d'analyse

### 3. Analyse et réflexion (20%)
- Recul critique sur le travail effectué
- Identification des difficultés rencontrées et solutions apportées
- Capacité à proposer des améliorations
- Analyse des compétences développées

### 4. Communication orale (15%)
- Clarté et structure de la présentation
- Qualité du support visuel (slides)
- Gestion du temps imparti
- Aisance à l'oral et contact avec le jury

### 5. Réponses aux questions (15%)
- Compréhension des questions posées
- Pertinence et précision des réponses
- Capacité à admettre ses limites
- Réactivité et adaptation

### Conseils pour réussir
- Préparez des réponses aux questions classiques (pourquoi ce stage, qu'avez-vous appris, etc.)
- Entraînez-vous à expliquer vos choix techniques simplement
- Ayez du recul sur votre travail : points forts, points à améliorer
- Restez honnête si vous ne savez pas répondre
- Montrez votre enthousiasme et votre implication
"""

QUICK_QUESTIONS = [
    "Comment se passe généralement une soutenance de stage ?",
    "Quels sont les critères d'évaluation du jury ?",
    "Comment bien présenter mon entreprise de stage ?",
    "Quelles questions classiques dois-je préparer ?",
    "Comment gérer le stress pendant la soutenance ?",
    "Combien de temps dure une présentation type ?",
]


class SEBService:
    """
    Service SEB (Student Evaluation Buddy) - Assistant pour la préparation de soutenance.

    Personnalité: Bienveillant, encourageant, pédagogue
    Connaissances: Rapport de l'étudiant + critères d'évaluation
    """

    def __init__(self):
        self.llm_service = LLMService()
        self.rag_service = RAGService()

    def chat(self, document_id: int, message: str, history: List[Dict[str, str]] = None) -> Dict[str, Any]:
        """
        Génère une réponse de SEB à un message de l'étudiant.

        Args:
            document_id: ID du document (rapport de l'étudiant)
            message: Message de l'étudiant
            history: Historique de la conversation

        Returns:
            Dict avec la réponse et les sources éventuelles
        """
        history = history or []

        # Récupérer le contexte du rapport si pertinent
        report_context = ""
        sources = []

        # Détecter si la question concerne le rapport
        report_keywords = ['rapport', 'stage', 'mission', 'projet', 'travail', 'entreprise',
                          'technique', 'développé', 'réalisé', 'implémenté', 'code', 'mon']
        needs_report_context = any(kw in message.lower() for kw in report_keywords)

        if needs_report_context and document_id:
            try:
                rag_result = self.rag_service.search(document_id, message, top_k=3)
                if rag_result['chunks']:
                    report_context = "\n\n".join([c['content'][:500] for c in rag_result['chunks']])
                    sources = [{"page": c.get('page_start')} for c in rag_result['chunks']]
            except Exception as e:
                print(f"Erreur RAG: {e}")

        # Construire le prompt
        prompt = self._build_prompt(message, history, report_context)

        # Appeler le LLM
        response = self.llm_service._call_ollama(prompt)

        return {
            "response": response,
            "sources": sources if sources else None
        }

    def _build_prompt(self, message: str, history: List[Dict[str, str]], report_context: str) -> str:
        """
        Construit le prompt pour SEB.
        """
        # Historique formaté
        history_text = ""
        if history:
            for msg in history[-6:]:  # Limiter à 6 derniers messages
                role = "Étudiant" if msg.get('role') == 'user' else "SEB"
                history_text += f"{role}: {msg.get('content', '')}\n"

        # Contexte du rapport si disponible
        report_section = ""
        if report_context:
            report_section = f"""
## Extraits pertinents du rapport de l'étudiant:
{report_context}
"""

        prompt = f"""Tu es SEB (Student Evaluation Buddy), un assistant bienveillant et pédagogue qui aide les étudiants à préparer leur soutenance de stage.

## Ton personnage:
- Tu es encourageant et positif, sans être condescendant
- Tu donnes des conseils pratiques et concrets
- Tu connais bien les attentes des jurys de soutenance
- Tu aides l'étudiant à prendre confiance en lui
- Tu réponds en français
- Tu utilises un ton amical mais professionnel (tutoiement autorisé)

## Tes connaissances:
{EVALUATION_CRITERIA}
{report_section}

## Historique de conversation:
{history_text}

## Message de l'étudiant:
{message}

## Instructions:
- Réponds de manière concise mais utile (2-4 paragraphes max)
- Si la question concerne le rapport, utilise les extraits fournis
- Si tu ne sais pas, admets-le honnêtement
- Termine par une question ou une suggestion d'action concrète quand c'est pertinent
- N'utilise pas de formules trop formelles comme "Cher étudiant"

Réponse de SEB:"""

        return prompt

    def get_welcome_message(self) -> str:
        """
        Message d'accueil de SEB.
        """
        return """Salut ! Je suis **SEB** (Student Evaluation Buddy), ton assistant pour préparer ta soutenance de stage.

Je connais ton rapport et les critères d'évaluation des jurys. Je peux t'aider à :

- Comprendre ce que le jury attend de toi
- Préparer les réponses aux questions classiques
- T'entraîner à présenter ton travail
- Identifier les points forts de ton stage

**Par quoi veux-tu commencer ?**"""

    def get_quick_questions(self) -> List[str]:
        """
        Retourne les questions rapides suggérées.
        """
        return QUICK_QUESTIONS
