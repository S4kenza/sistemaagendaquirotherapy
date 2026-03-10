import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { servicesController } from "./services.controller.js";

export const servicesRoutes = Router();

// USER puede listar
servicesRoutes.get("/", requireAuth, servicesController.list);

// Solo SECRETARY/ADMIN gestionan
servicesRoutes.post("/", requireAuth, requireRole("SECRETARY", "ADMIN"), servicesController.create);
servicesRoutes.patch("/:id", requireAuth, requireRole("SECRETARY", "ADMIN"), servicesController.update);