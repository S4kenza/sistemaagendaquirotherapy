import type { Request, Response } from "express";
import { createServiceSchema, updateServiceSchema } from "./services.schemas.js";
import { listServices, createService, updateService } from "./services.service.js";

export const servicesController = {
  async list(req: Request, res: Response) {
    const all = req.query.all === "true";
    const items = await listServices(!all);
    res.json({ services: items });
  },

  async create(req: Request, res: Response) {
    const parsed = createServiceSchema.safeParse(req.body ?? {});
    if (!parsed.success) return res.status(400).json({ message: "Invalid body", issues: parsed.error.issues });
    const s = await createService(parsed.data);
    res.status(201).json({ service: s });
  },

  async update(req: Request, res: Response) {
    const id = BigInt(req.params.id);
    const parsed = updateServiceSchema.safeParse(req.body ?? {});
    if (!parsed.success) return res.status(400).json({ message: "Invalid body", issues: parsed.error.issues });

    const s = await updateService(id, parsed.data);
    res.json({ service: s });
  },
};