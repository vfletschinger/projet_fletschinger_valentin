import { NextFunction, Request, Response } from "express";
import { TokenExpiredError } from "jsonwebtoken";
import { TokenPayload, verifyAccessToken } from "../utils/jwt";

declare global {
  namespace Express {
    interface Request {
      /** Payload du JWT validé par `authenticateJWT`, disponible dans les contrôleurs des routes protégées. */
      token?: TokenPayload;
    }
  }
}

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

const unauthorized = (res: Response, message: string): void => {
  // `WWW-Authenticate` indique au client quel schéma d'authentification est attendu (RFC 6750)
  res.setHeader("WWW-Authenticate", "Bearer");
  res.status(401).json({ message });
};

/**
 * Protège une route : exige `Authorization: Bearer <token>`, vérifie la signature HS256 et
 * l'expiration du jeton, puis l'attache à `req.token`. Répond 401 dans tous les autres cas.
 */
export const authenticateJWT = (req: Request, res: Response, next: NextFunction): void => {
  const match = BEARER_PATTERN.exec(req.headers.authorization ?? "");
  if (!match) {
    unauthorized(res, "Authentification requise : en-tête « Authorization: Bearer <token> » manquant.");
    return;
  }

  try {
    req.token = verifyAccessToken(match[1]);
    next();
  } catch (err: unknown) {
    unauthorized(
      res,
      err instanceof TokenExpiredError
        ? "Votre session a expiré, reconnectez-vous."
        : "Jeton d'authentification invalide."
    );
  }
};

export default authenticateJWT;
