import { Application, Router } from "express";
import authController from "../controllers/auth.controllers";

export default (app: Application): void => {
  const router = Router();

  // Route publique POST /api/auth/login : { email, password } → { accessToken, refreshToken, user }
  router.post("/login", authController.login);

  // Route publique POST /api/auth/refresh : { refreshToken } → { accessToken }
  router.post("/refresh", authController.refresh);

  app.use("/api/auth", router);
};
