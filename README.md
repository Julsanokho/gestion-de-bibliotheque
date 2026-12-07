# Gestion de bibliothèque — Architecture microservices

Projet opérationnel — Master 2 IL — UN-CHK (sujet de rattrapage).

Dépôt GitHub : https://github.com/Julsanokho/gestion-de-bibliotheque

Application web de gestion de bibliothèque : les membres créent un compte, consultent le catalogue, empruntent et rendent des livres. L'administrateur gère le catalogue, les comptes utilisateurs et suit tous les emprunts.

L'application repose sur trois microservices indépendants, chacun avec sa propre base PostgreSQL, accessibles via une API Gateway.

## Architecture

```
                    ┌──────────────────┐
     Navigateur ───▶│     frontend     │  Next.js            :3000
                    └────────┬─────────┘
                             │
                    ┌────────▼─────────┐
                    │   api-gateway    │  Node.js / Express  :8080
                    └──┬──────┬──────┬─┘
   /api/auth           │      │      │  /api/loans
   /api/users          │      │ /api/books
         ┌─────────────▼┐ ┌───▼──────────┐ ┌▼─────────────┐
         │ users-service│ │ books-service│◀│ loans-service│
         └──────┬───────┘ └──────┬───────┘ └──────┬───────┘
         ┌──────▼───────┐ ┌──────▼───────┐ ┌──────▼───────┐
         │   users-db   │ │   books-db   │ │   loans-db   │  PostgreSQL 16
         └──────────────┘ └──────────────┘ └──────────────┘
```

| Service         | Rôle                                      | Port | Exposé sur la machine |
|-----------------|-------------------------------------------|------|-----------------------|
| `frontend`      | Interface web                             | 3000 | Oui                   |
| `api-gateway`   | Point d'entrée unique, contrôle d'accès   | 8080 | Oui                   |
| `users-service` | Comptes, connexion, gestion des utilisateurs | 3003 | Non                   |
| `books-service` | Catalogue de livres et stock              | 3001 | Non                   |
| `loans-service` | Emprunts et retours                       | 3002 | Non                   |
| `users-db`, `books-db`, `loans-db` | Une base par service   | 5432 | Non                   |

**Principes appliqués**

- **Une base par service** : chaque service n'accède qu'à sa propre base. Aucune table n'est partagée.
- **Communication REST entre services** : lors d'un emprunt, `loans-service` demande à `books-service` de retirer un exemplaire du stock, et de le remettre au retour.
- **API Gateway** : le client ne connaît qu'une adresse (`localhost:8080`). Les services et les bases ne sont joignables qu'à l'intérieur du réseau Docker.
- **Authentification** : `users-service` délivre un jeton JWT à la connexion. La gateway vérifie ce jeton à chaque requête, applique les droits (public / connecté / admin) puis transmet l'identité de l'utilisateur aux services.

## Démarrage

Prérequis : [Docker Desktop](https://www.docker.com/products/docker-desktop/) (ou Docker Engine + Compose v2), Git, et les ports `3000` et `8080` libres.

Récupérer le projet (ou télécharger le ZIP depuis la page GitHub : **Code → Download ZIP**) :

```bash
git clone https://github.com/Julsanokho/gestion-de-bibliotheque.git
cd gestion-de-bibliotheque
```

Puis, à la racine du projet :

```bash
docker compose up -d --build
```

Le premier lancement prend quelques minutes. Vérifier ensuite que les huit conteneurs sont démarrés :

```bash
docker compose ps
```

| Accès          | URL                   |
|----------------|-----------------------|
| Interface web  | http://localhost:3000 |
| API Gateway    | http://localhost:8080 |

### Comptes de démonstration

Ces deux comptes sont créés automatiquement au démarrage de `users-service`. Aucune manipulation n'est nécessaire.

| Rôle           | E-mail                             | Mot de passe |
|----------------|------------------------------------|--------------|
| Administrateur | `souleymane.sanokho1@unchk.edu.sn` | `admin123`   |
| Membre         | `sanokho@bibliotheque.sn`          | `membre123`  |

- N'importe qui peut créer son propre compte depuis la page **Créer un compte** : ce sera toujours un compte membre.
- Seul un administrateur peut créer d'autres administrateurs (page **Utilisateurs**).
- Un compte de démonstration modifié (mot de passe changé, par exemple) n'est pas écrasé au redémarrage.

Le catalogue contient 11 livres au départ. La base des emprunts est vide.

## Tester l'interface web

1. Ouvrir http://localhost:3000 : page d'accueil avec statistiques et derniers livres.
2. **Créer un compte** (bouton en haut à droite) ou se connecter avec le compte membre.
3. **Catalogue** : rechercher, filtrer par catégorie ou n'afficher que les livres disponibles.
4. Ouvrir un livre puis cliquer sur **Emprunter** : le nombre d'exemplaires disponibles diminue.
5. **Mes emprunts** : l'emprunt apparaît « En cours ». Cliquer sur **Rendre** pour le clôturer.
6. Menu utilisateur → **Mon profil** : changer le mot de passe. **Se déconnecter** depuis le même menu.
7. Se connecter avec le compte administrateur :
   - **Livres** : ajouter, modifier, supprimer un livre ;
   - **Emprunts** : voir les emprunts de tous les membres et enregistrer un retour ;
   - **Utilisateurs** : ajouter un membre ou un administrateur, modifier un compte (nom, e-mail, rôle, mot de passe), supprimer un compte. Un administrateur ne peut ni supprimer son propre compte, ni retirer ses propres droits.

Sur petit écran, la navigation passe dans le menu ☰.

## Tester l'API

Toutes les requêtes passent par la gateway. Les exemples utilisent `curl` dans un terminal bash (Linux, macOS ou Git Bash sous Windows), dans l'ordre et sur des bases vierges, pour que les identifiants indiqués correspondent. Postman fonctionne aussi : ajouter l'en-tête `Authorization: Bearer <token>` sur les routes protégées.

### 1. Vérifier la gateway et consulter le catalogue (public)

```bash
curl http://localhost:8080/health

curl http://localhost:8080/api/books
curl "http://localhost:8080/api/books?available=true"
curl http://localhost:8080/api/books/1
```

### 2. Créer un compte et se connecter

```bash
# Inscription → 201, renvoie un token et l'utilisateur
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name": "Moussa Ndiaye", "email": "moussa@example.com", "password": "secret123"}'

# Connexion : le token est conservé dans la variable TOKEN
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "moussa@example.com", "password": "secret123"}' \
  | sed -E 's/.*"token":"([^"]+)".*/\1/')

# Profil de l'utilisateur connecté
curl http://localhost:8080/api/auth/me -H "Authorization: Bearer $TOKEN"
```

### 3. Emprunter et rendre un livre

```bash
# Emprunter le livre n°1 → 201, retour prévu dans 14 jours
curl -X POST http://localhost:8080/api/loans \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"book_id": 1}'

# Le stock du livre n°1 est passé de 3 à 2 (available_copies)
curl http://localhost:8080/api/books/1

# Mes emprunts (tous / en cours / rendus)
curl http://localhost:8080/api/loans -H "Authorization: Bearer $TOKEN"
curl "http://localhost:8080/api/loans?status=active" -H "Authorization: Bearer $TOKEN"

# Rendre le livre → le stock du livre n°1 revient à 3
curl -X PATCH http://localhost:8080/api/loans/1/return -H "Authorization: Bearer $TOKEN"
```

### 4. Changer le mot de passe

```bash
curl -X PUT http://localhost:8080/api/auth/password \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"current_password": "secret123", "new_password": "nouveau456"}'
```

La déconnexion se fait côté client : le token est simplement supprimé.

### 5. Gérer le catalogue (administrateur)

```bash
ADMIN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "souleymane.sanokho1@unchk.edu.sn", "password": "admin123"}' \
  | sed -E 's/.*"token":"([^"]+)".*/\1/')

# Ajouter un livre → 201, id 12
curl -X POST http://localhost:8080/api/books \
  -H "Authorization: Bearer $ADMIN" \
  -H "Content-Type: application/json" \
  -d '{"title": "Ville cruelle", "author": "Mongo Beti", "category": "Roman", "published_year": 1954, "total_copies": 2}'

# Modifier le livre
curl -X PUT http://localhost:8080/api/books/12 \
  -H "Authorization: Bearer $ADMIN" \
  -H "Content-Type: application/json" \
  -d '{"title": "Ville cruelle", "author": "Mongo Beti", "category": "Roman", "published_year": 1954, "total_copies": 3}'

# Supprimer le livre
curl -X DELETE http://localhost:8080/api/books/12 -H "Authorization: Bearer $ADMIN"

# Voir les emprunts de tous les membres
curl http://localhost:8080/api/loans -H "Authorization: Bearer $ADMIN"
```

### 6. Gérer les utilisateurs (administrateur)

```bash
# Lister les comptes
curl http://localhost:8080/api/users -H "Authorization: Bearer $ADMIN"

# Créer un administrateur → 201, id 4 (après les deux comptes de démo et celui de l'étape 2)
curl -X POST http://localhost:8080/api/users   -H "Authorization: Bearer $ADMIN"   -H "Content-Type: application/json"   -d '{"name": "Fatou Sow", "email": "fatou@bibliotheque.sn", "password": "fatou123", "role": "admin"}'

# Le modifier : rôle membre et nouveau mot de passe ("password" est facultatif)
curl -X PUT http://localhost:8080/api/users/4   -H "Authorization: Bearer $ADMIN"   -H "Content-Type: application/json"   -d '{"name": "Fatou Sow", "email": "fatou@bibliotheque.sn", "role": "member", "password": "nouveau123"}'

# Le supprimer → 204
curl -X DELETE http://localhost:8080/api/users/4 -H "Authorization: Bearer $ADMIN"
```

### 7. Règles à vérifier

| Scénario                                                      | Réponse attendue   |
|---------------------------------------------------------------|--------------------|
| Emprunter sans token                                          | `401 Unauthorized` |
| Se connecter avec un mauvais mot de passe                     | `401 Unauthorized` |
| Un membre ajoute un livre (`POST /api/books` avec `$TOKEN`)   | `403 Forbidden`    |
| Un membre liste les comptes (`GET /api/users` avec `$TOKEN`)  | `403 Forbidden`    |
| Appeler `PATCH /api/books/1/stock` depuis l'extérieur         | `403 Forbidden`    |
| Créer un compte avec un e-mail déjà utilisé                   | `409 Conflict`     |
| Emprunter deux fois le même livre                             | `409 Conflict`     |
| Emprunter un 4ᵉ livre (limite : 3 emprunts en cours)          | `409 Conflict`     |
| Emprunter le livre n°4 alors que son unique exemplaire est pris | `409 Conflict`   |
| Rendre un emprunt déjà rendu                                  | `409 Conflict`     |
| L'administrateur supprime son propre compte (`/api/users/1`)  | `400 Bad Request`  |
| L'administrateur se donne le rôle `member`                    | `400 Bad Request`  |
| Supprimer un livre dont un exemplaire est emprunté            | `409 Conflict`     |
| Consulter l'emprunt d'un autre membre                         | `404 Not Found`    |
| Emprunter un livre inexistant (`"book_id": 999`)              | `404 Not Found`    |
| Mot de passe de moins de 6 caractères, livre sans titre       | `400 Bad Request`  |

### Récapitulatif des routes

| Méthode  | Route                    | Accès     | Description                                   |
|----------|--------------------------|-----------|-----------------------------------------------|
| `POST`   | `/api/auth/register`     | Public    | Création de compte                            |
| `POST`   | `/api/auth/login`        | Public    | Connexion, renvoie un token                   |
| `GET`    | `/api/auth/me`           | Connecté  | Utilisateur courant                           |
| `PUT`    | `/api/auth/password`     | Connecté  | Changement de mot de passe                    |
| `GET`    | `/api/books`             | Public    | Liste des livres (`?available=true`)          |
| `GET`    | `/api/books/:id`         | Public    | Détail d'un livre                             |
| `POST`   | `/api/books`             | Admin     | Ajout d'un livre                              |
| `PUT`    | `/api/books/:id`         | Admin     | Modification d'un livre                       |
| `DELETE` | `/api/books/:id`         | Admin     | Suppression d'un livre                        |
| `GET`    | `/api/loans`             | Connecté  | Mes emprunts, ou tous pour l'admin (`?status=active\|returned`) |
| `GET`    | `/api/loans/:id`         | Connecté  | Détail d'un emprunt                           |
| `POST`   | `/api/loans`             | Connecté  | Emprunt d'un livre                            |
| `PATCH`  | `/api/loans/:id/return`  | Connecté  | Retour d'un livre (propriétaire ou admin)     |
| `GET`    | `/api/users`             | Admin     | Liste des comptes                             |
| `POST`   | `/api/users`             | Admin     | Création d'un compte (membre ou admin)        |
| `PUT`    | `/api/users/:id`         | Admin     | Modification d'un compte                      |
| `DELETE` | `/api/users/:id`         | Admin     | Suppression d'un compte                       |

La route `PATCH /books/:id/stock` de `books-service` est réservée à `loans-service` dans le réseau Docker : la gateway la bloque.

## Arrêter le projet

```bash
docker compose down        # arrête les conteneurs, conserve les données
docker compose down -v     # arrête et supprime les données (bases réinitialisées)
```

## Structure du projet

```
gestion-de-bibliotheque/
├── docker-compose.yml
├── api-gateway/          # Express : routage, vérification du JWT, droits d'accès
│   ├── Dockerfile
│   └── src/
├── users-service/        # Express + PostgreSQL : comptes et authentification
│   ├── Dockerfile
│   ├── db/init.sql       # schéma
│   └── src/              # seed.js : comptes de démonstration créés au démarrage
├── books-service/        # Express + PostgreSQL : catalogue
│   ├── Dockerfile
│   ├── db/init.sql       # schéma + 11 livres
│   └── src/
├── loans-service/        # Express + PostgreSQL : emprunts
│   ├── Dockerfile
│   ├── db/init.sql
│   └── src/              # booksClient.js : appels REST vers books-service
└── frontend/             # Next.js
    ├── Dockerfile
    ├── app/              # pages (accueil, catalogue, emprunts, profil, admin…)
    ├── components/       # barre de navigation, cartes, fenêtres modales…
    └── lib/api.js        # appels vers la gateway
```
