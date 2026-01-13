FROM python:3.11-slim

WORKDIR /app

# Installation des dépendances système pour PDF/DOCX
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copie et installation des dépendances Python
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copie du code source
COPY . .

# Création du dossier uploads
RUN mkdir -p /app/uploads

# Port Flask
EXPOSE 5000

# Variable d'environnement pour Flask
ENV FLASK_APP=app.main:app

# Commande de démarrage (dev avec rechargement auto)
CMD ["python", "-m", "flask", "run", "--host=0.0.0.0", "--port=5000", "--reload"]
