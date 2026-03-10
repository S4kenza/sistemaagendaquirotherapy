// Auth routes
import { Router } from "express";
import { authController } from "./auth.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";

export const authRoutes = Router();

authRoutes.post("/register", authController.register);
authRoutes.post("/login", authController.login);
authRoutes.post("/refresh", authController.refresh);
authRoutes.post("/logout", requireAuth, authController.logoutMe);
authRoutes.get("/me", requireAuth, authController.me);