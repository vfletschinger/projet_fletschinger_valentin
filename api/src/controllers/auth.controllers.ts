import { Request, Response } from "express";
import { JsonWebTokenError } from "jsonwebtoken";
import db from "../models";
import { sendError, trimmed } from "../utils/http";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt";
import { verifyPassword } from "../utils/password";

const Users = db.users;

/**
 * Vérifie le couple email / mot de passe puis renvoie `{ accessToken, refreshToken, user }` :
 * les deux JWT signés et le compte (sans mot de passe).
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  const body: Record<string, unknown> = req.body ?? {};
  const email = (trimmed(body.email) ?? "").toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    res.status(400).json({ message: "L'email et le mot de passe sont requis." });
    return;
  }

  try {
    const user = await Users.findOne({ where: { email } });
    // Même réponse que l'email soit inconnu ou le mot de passe faux : on ne révèle pas les comptes
    if (!user || !(await verifyPassword(password, user.password))) {
      res.status(401).json({ message: "Email ou mot de passe incorrect." });
      return;
    }
    res.status(200).json({
      accessToken: signAccessToken(user),
      refreshToken: signRefreshToken(user),
      user
    });
  } catch (err: unknown) {
    sendError(res, err, "Erreur lors de la connexion");
  }
};

/**
 * Échange un refresh token valide contre un nouvel access token.
 */
export const refresh = async (req: Request, res: Response): Promise<void> => {
  const body: Record<string, unknown> = req.body ?? {};

  try {
    const { sub } = verifyRefreshToken(trimmed(body.refreshToken) ?? "");
    const user = await Users.findByPk(sub);
    // Le compte a pu être supprimé depuis l'émission du jeton
    if (!user) {
      res.status(401).json({ message: "Votre session a expiré, reconnectez-vous." });
      return;
    }
    res.status(200).json({ accessToken: signAccessToken(user) });
  } catch (err: unknown) {
    // Jeton absent, altéré ou expiré (TokenExpiredError hérite de JsonWebTokenError)
    if (err instanceof JsonWebTokenError) {
      res.status(401).json({ message: "Votre session a expiré, reconnectez-vous." });
      return;
    }
    sendError(res, err, "Erreur lors du renouvellement de la session");
  }
};

export default { login, refresh };
