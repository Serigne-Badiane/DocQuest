# DocQuest

Application d'aide à la préparation de soutenance de rapport de stage. 100% local, respectueux du RGPD.

## Fonctionnalités

- **Tableau de bord** : Score de qualité, statistiques, conseils personnalisés
- **Entrainement** : Questions types que le jury pourrait poser
- **Orthographe** : Correction orthographique avec suggestions
- **Assistant SEB** : Chatbot connaissant votre rapport et les critères d'évaluation

## Prérequis

- [Docker](https://docs.docker.com/get-docker/) et [Docker Compose](https://docs.docker.com/compose/install/)
- 8 Go de RAM minimum (pour les modèles IA)
- 10 Go d'espace disque (pour les modèles)

## Installation

### 1. Cloner le projet

```bash
git clone <url-du-repo> DocQuest
cd DocQuest
```

### 2. Lancer les conteneurs

```bash
docker-compose up -d
```

Attendez que tous les services démarrent (1-2 minutes).

### 3. Télécharger les modèles IA (obligatoire au premier lancement)

```bash
# Modèle LLM pour les questions et le chatbot (~4 Go)
docker exec -it docquest-ollama ollama pull mistral:7b

# Modèle d'embedding pour la recherche sémantique (~300 Mo)
docker exec -it docquest-ollama ollama pull nomic-embed-text
```

> **Note** : Le téléchargement peut prendre plusieurs minutes selon votre connexion.

### 4. Vérifier l'installation

```bash
# Vérifier que les conteneurs tournent
docker-compose ps

# Vérifier que les modèles sont installés
docker exec -it docquest-ollama ollama list

# Tester l'API backend
curl http://localhost:5000/api/health
```

## Utilisation

- **Application** : http://localhost:3000
- **API** : http://localhost:5000

1. Importez votre rapport de stage (PDF ou DOCX)
2. Attendez l'analyse (2-5 minutes selon la taille)
3. Explorez le tableau de bord, entraînez-vous aux questions, corrigez l'orthographe

## Architecture

```
DocQuest/
├── frontend/          # React (port 3000)
├── backend/           # Flask API (port 5000)
├── docker-compose.yml # Orchestration
└── README.md
```

Services Docker :
- `docquest-frontend` : Interface React
- `docquest-backend` : API Flask
- `docquest-db` : PostgreSQL + pgvector
- `docquest-ollama` : Serveur LLM local
- `docquest-languagetool` : Correction orthographique

## Configuration (optionnel)

Créez un fichier `.env` à la racine pour personnaliser :

```env
# Modèle LLM (défaut: mistral:7b)
LLM_MODEL=mistral:7b

# Nombre max de questions générées (défaut: 50)
MAX_QUESTIONS=50

# Questions par section (défaut: 3)
QUESTIONS_PER_CHUNK=3
```

## Dépannage

### Les outils IA ne fonctionnent pas

```bash
# Vérifier que Ollama tourne
docker logs docquest-ollama

# Vérifier les modèles installés
docker exec -it docquest-ollama ollama list

# Si vide, télécharger les modèles
docker exec -it docquest-ollama ollama pull mistral:7b
docker exec -it docquest-ollama ollama pull nomic-embed-text
```

### Erreur de connexion à la base de données

```bash
# Redémarrer les services
docker-compose down
docker-compose up -d
```

### Réinitialiser complètement

```bash
docker-compose down -v  # Supprime aussi les volumes (données)
docker-compose up -d
# Puis re-télécharger les modèles
```

## Développement

```bash
# Logs en temps réel
docker-compose logs -f

# Logs d'un service spécifique
docker-compose logs -f backend

# Reconstruire après modifications
docker-compose up -d --build
```

## Licence

Projet éducatif - Usage interne uniquement.
