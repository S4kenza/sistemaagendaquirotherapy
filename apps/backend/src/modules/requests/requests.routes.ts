import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { requestsController } from "./requests.controller.js";

export const requestsRoutes = Router();

requestsRoutes.post("/", requireAuth, requireRole("USER", "SECRETARY", "ADMIN"), requestsController.create);
requestsRoutes.get("/my", requireAuth, requestsController.my);

requestsRoutes.get("/inbox", requireAuth, requireRole("SECRETARY", "ADMIN"), requestsController.inbox);
requestsRoutes.get("/scheduled", requireAuth, requireRole("SECRETARY", "ADMIN"), requestsController.scheduled);
requestsRoutes.patch("/:id/approve", requireAuth, requireRole("SECRETARY", "ADMIN"), requestsController.approve);
requestsRoutes.patch("/:id/reject", requireAuth, requireRole("SECRETARY", "ADMIN"), requestsController.reject);
