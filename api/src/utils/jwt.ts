import jwt from "jsonwebtoken";
import { UserInstance } from "../models/users.model";

/** Durée de vie de l'access token : courte, pour limiter l'impact d'un jeton intercepté. */
export const JWT_EXPIRES_IN = "1800s";

/** HS256 : signature HMAC avec une clé secrète connue du seul serveur. */
const ALGORITHM = "HS256";

/** Secret de repli, réservé au développement local : sans lui, `npm run dev` exigerait un .env complet. */
const DEV_SECRET = "dev-secret-a-ne-pas-utiliser-en-production";

const secret = process.env.JWT_SECRET ?? (process.env.NODE_ENV === "production" ? undefined : DEV_SECRET);
if (!secret) {
  throw new Error("JWT_SECRET manquante : renseignez-la dans les variables d'environnement.");
}
if (secret === DEV_SECRET) {
  console.warn("JWT_SECRET absente : utilisation d'un secret de développement.");
}

/**
 * Claims personnalisés du jeton ; `sub` (id du compte), `iat` et `exp` sont ajoutés par
 * `jsonwebtoken`. Le payload n'est que signé, pas chiffré : il ne contient jamais le mot de passe.
 */
export interface TokenPayload {
  sub: string;
  login: string;
  email: string;
  iat: number;
  exp: number;
}

/** Signe un access token pour ce compte. */
export const signToken = (user: UserInstance): string =>
  jwt.sign({ login: user.login, email: user.email }, secret, {
    algorithm: ALGORITHM,
    expiresIn: JWT_EXPIRES_IN,
    subject: user.id
  });

/**
 * Vérifie la signature et l'expiration du jeton, puis renvoie son payload.
 * Lève `TokenExpiredError` ou `JsonWebTokenError` si le jeton est refusé.
 */
export const verifyToken = (token: string): TokenPayload =>
  // `algorithms` empêche un jeton forgé de choisir lui-même son algorithme (ex. "none")
  jwt.verify(token, secret, { algorithms: [ALGORITHM] }) as TokenPayload;
