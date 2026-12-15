import { Application, Router } from "express";
import userController from "../controllers/user.controllers";
import { requireUuid } from "../utils/http";
import { authenticateJWT } from "../middlewares/authenticateJWT";

export default (app: Application): void => {
  const router = Router();

  // Toutes les routes /:id refusent d'emblée un id qui n'est pas un UUID
  router.param("id", requireUuid(userController.notFound));

  // Route publique POST /api/users (inscription) : il faut pouvoir s'inscrire sans jeton.
  router.post("/", userController.create);

  // Routes protégées par le JWT.
  // Route GET /api/users
  router.get("/", authenticateJWT, userController.getAll);

  // Route DELETE /api/users/:id
  router.delete("/:id", authenticateJWT, userController.remove);

  app.use("/api/users", router);
};
