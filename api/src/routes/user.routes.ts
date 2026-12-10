import { Application, Router } from "express";
import userController from "../controllers/user.controllers";
import { requireUuid } from "../utils/http";
import { checkJwt } from "./jwtMiddleware";

export default (app: Application): void => {
  const router = Router();

  // Toutes les routes /:id refusent d'emblée un id qui n'est pas un UUID
  router.param("id", requireUuid(userController.notFound));

  // Routes publiques : il faut pouvoir s'inscrire et se connecter sans jeton.
  // Route POST /api/users (inscription)
  router.post("/", userController.create);

  // Route POST /api/users/login : renvoie le JWT dans l'en-tête Authorization
  router.post("/login", userController.login);

  // Routes protégées par le JWT.
  // Route GET /api/users
  router.get("/", checkJwt, userController.getAll);

  // Route DELETE /api/users/:id
  router.delete("/:id", checkJwt, userController.remove);

  app.use("/api/users", router);
};
