import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { googleController } from "./google.controller.js";

export const googleRoutes = Router();

// Solo secretary/admin conecta Google
googleRoutes.get("/connect-url", requireAuth, requireRole("SECRETARY", "ADMIN"), googleController.connectUrl);
googleRoutes.get("/connect", requireAuth, requireRole("SECRETARY", "ADMIN"), googleController.connect);
googleRoutes.get("/oauth2callback", googleController.oauthCallback);

// Eventos del calendario (vista secretary)
googleRoutes.get("/events", requireAuth, requireRole("SECRETARY", "ADMIN"), googleController.listEvents);

// Estado conexion
googleRoutes.get("/status", requireAuth, requireRole("SECRETARY", "ADMIN"), googleController.status);
