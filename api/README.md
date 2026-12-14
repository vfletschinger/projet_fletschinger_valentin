# api — Backend

API Express + Sequelize branchée sur PostgreSQL. Le front Angular se trouve dans `../Front`.

## Lancer en local

1. `npm install`
2. Créer `api/.env` (ignoré par git) avec l'URL de la base, par exemple l'« External
   Database URL » de la base Render :

   ```
   DATABASE_URL=postgresql://user:motdepasse@hote.oregon-postgres.render.com/pollution_db
   JWT_SECRET=une-longue-chaine-aleatoire
   ```

   `JWT_SECRET` signe les jetons ; sans elle, un secret de développement est utilisé (refusé
   quand `NODE_ENV=production`). Pour en générer une :
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

3. `npm run dev` → http://localhost:3000/api/pollutions

Au démarrage, `sequelize.sync({ alter: true })` crée les tables `pollution` et `users` si
elles n'existent pas (ou leur ajoute les colonnes apparues dans les modèles, comme
`dangerIndex`), puis insère un jeu de pollutions d'exemple si la table est vide.

Côté front, `ng serve` interroge directement cette API (`useApiMock: false` dans
`environment.development.ts`) : lancer `npm run dev` ici avant `ng serve` dans `../Front`.

## Organisation

- `src/models/` : entités Sequelize et leurs validations (`*.model.ts`)
- `src/controllers/` : logique des requêtes (`findAll`, `findByPk`, `create`, `update`, `destroy`)
- `src/routes/` : association verbe HTTP + chemin → contrôleur, et `jwtMiddleware.ts` (`checkJwt`)
- `src/utils/` : helpers partagés (réponses d'erreur, hachage du mot de passe, signature des JWT)

## Déploiement

`../render.yaml` (Blueprint Render) crée la base `pollution-db` et le service
`pollution-api`, qui reçoit `DATABASE_URL` automatiquement et un `JWT_SECRET` généré par Render.

## Contrat attendu par le front

Le front s'appuie sur ce contrat ; ses intercepteurs `Front/src/app/services/*-mock.ts`
le reproduisent quand `environment.useApiMock` vaut `true` (pour travailler sans base).

### Endpoints

| Méthode  | Route                  | JWT | Corps              | Réponse                           |
| -------- | ---------------------- | --- | ------------------ | --------------------------------- |
| `GET`    | `/api/users`           | oui | —                  | `200` + `User[]`                  |
| `POST`   | `/api/users`           | non | `UserRequest`      | `201` + `User`, `400`, `409`      |
| `POST`   | `/api/users/login`     | non | `LoginRequest`     | `200` + `User` + JWT, `400`, `401` |
| `DELETE` | `/api/users/:id`       | oui | —                  | `204`, `404`                      |
| `GET`    | `/api/pollutions`      | oui | —                  | `200` + `Pollution[]`             |
| `GET`    | `/api/pollutions/:id`  | oui | —                  | `200` + `Pollution`, `404`        |
| `POST`   | `/api/pollutions`      | oui | `PollutionRequest` | `201` + `Pollution`, `400`        |
| `PUT`    | `/api/pollutions/:id`  | oui | `PollutionRequest` | `200` + `Pollution`, `400`, `404` |
| `DELETE` | `/api/pollutions/:id`  | oui | —                  | `204`, `404`                      |

Les types sont définis dans `Front/src/app/models/`. Le mot de passe est haché (scrypt)
avant l'écriture et n'est jamais renvoyé. En cas d'erreur, le corps contient
`{ "message": "..." }`, affiché tel quel à l'utilisateur.

### Authentification JWT

`POST /api/users/login` vérifie le couple login / mot de passe puis renvoie le compte dans le
corps et un JWT dans l'en-tête `Authorization: Bearer <token>` (exposé par CORS). Le jeton est
signé en HS256 avec `JWT_SECRET`, expire au bout de 30 minutes et porte les claims `sub` (id du
compte), `login`, `email`, `iat` et `exp`.

Les routes marquées « oui » passent par le middleware `checkJwt` : elles exigent l'en-tête
`Authorization: Bearer <token>` et répondent `401` + `{ "message": "..." }` si le jeton manque,
est altéré ou a expiré. Côté front, `authInterceptor` ajoute ce jeton à chaque requête et ramène
à l'écran de connexion sur un `401`.
