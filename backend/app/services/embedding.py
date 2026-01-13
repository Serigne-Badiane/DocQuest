from typing import List
import requests
from app.config import Config


class EmbeddingService:
    """Service pour générer des embeddings via Ollama."""

    def __init__(self):
        self.base_url = Config.OLLAMA_BASE_URL
        self.model = Config.EMBEDDING_MODEL

    def embed_text(self, text: str) -> List[float]:
        """
        Génère un embedding pour un texte.

        Returns:
            List[float]: Vecteur de dimension 768
        """
        response = requests.post(
            f"{self.base_url}/api/embeddings",
            json={
                "model": self.model,
                "prompt": text
            },
            timeout=60
        )
        response.raise_for_status()

        return response.json()["embedding"]

    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """
        Génère des embeddings pour plusieurs textes.

        Note: Ollama ne supporte pas le batch nativement,
        donc on fait des appels séquentiels.
        """
        embeddings = []
        for text in texts:
            embedding = self.embed_text(text)
            embeddings.append(embedding)
        return embeddings

    def check_model_available(self) -> bool:
        """Vérifie si le modèle d'embedding est disponible."""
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
