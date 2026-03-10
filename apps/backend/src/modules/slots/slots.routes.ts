import { Router } from "express";
import { validate } from "../../middlewares/validate.middleware.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { slotsController } from "./slots.controller.js";
import { createDayOffSchema, createSlotSchema, updateScheduleSchema } from "./slots.schemas.js";

export const slotsRoutes = Router();

slotsRoutes.get("/public", requireAuth, slotsController.listPublicOpen);
slotsRoutes.get("/calendar", requireAuth, slotsController.listCalendar);
slotsRoutes.get("/schedule", requireAuth, requireRole("SECRETARY", "ADMIN"), slotsController.listSchedule);

slotsRoutes.put("/schedule", requireAuth, requireRole("SECRETARY", "ADMIN"), validate(updateScheduleSchema), slotsController.updateSchedule);
slotsRoutes.post("/day-offs", requireAuth, requireRole("SECRETARY", "ADMIN"), validate(createDayOffSchema), slotsController.createDayOff);
slotsRoutes.delete("/day-offs/:id", requireAuth, requireRole("SECRETARY", "ADMIN"), slotsController.deleteDayOff);

slotsRoutes.post("/", requireAuth, requireRole("SECRETARY", "ADMIN"), validate(createSlotSchema), slotsController.createSlot);
slotsRoutes.patch("/:id/cancel", requireAuth, requireRole("SECRETARY", "ADMIN"), slotsController.cancelSlot);
