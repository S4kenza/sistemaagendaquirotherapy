// Users routes
import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { usersController } from "./users.controller.js";

export const usersRoutes = Router();

usersRoutes.get("/me", requireAuth, usersController.me);
usersRoutes.patch("/me/profile", requireAuth, usersController.updateMyProfile);

// Admin
usersRoutes.get("/", requireAuth, requireRole("ADMIN"), usersController.list);
usersRoutes.patch("/:id", requireAuth, requireRole("ADMIN"), usersController.adminUpdate);