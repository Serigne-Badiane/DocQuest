FROM node:20-alpine

WORKDIR /app

# Copie des fichiers de dépendances
COPY package*.json ./

# Installation des dépendances
RUN npm install

# Copie du code source
COPY . .

# Port React dev server
EXPOSE 3000

# Commande de démarrage (dev avec hot reload)
CMD ["npm", "start"]
