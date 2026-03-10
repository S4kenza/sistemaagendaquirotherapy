// Users controller
import type { Request, Response } from "express";
import { updateProfileSchema, adminUpdateRoleSchema } from "./users.schemas.js";
import { getMe, updateMyProfile, listUsers, adminUpdateUser } from "./users.service.js";

export const usersController = {
  async me(req: Request, res: Response) {
    const userId = BigInt(req.auth!.userId);
    const user = await getMe(userId);
    res.json({ user });
  },

  async updateMyProfile(req: Request, res: Response) {
    const userId = BigInt(req.auth!.userId);
    const parsed = updateProfileSchema.safeParse(req.body ?? {});
    if (!parsed.success) return res.status(400).json({ message: "Invalid body", issues: parsed.error.issues });

    const data = { ...parsed.data } as any;
    if (data.birthDate) data.birthDate = new Date(data.birthDate);
    try {
      const user = await updateMyProfile(userId, data);
      return res.json({ user });
    } catch (err: any) {
      if (err?.code === "P2002" && Array.isArray(err?.meta?.target) && err.meta.target.includes("id_number")) {
        return res.status(409).json({ message: "La cedula ya esta registrada en otro usuario." });
      }
      console.error(err);
      return res.status(500).json({ message: "No se pudo actualizar el perfil." });
    }
  },

  async list(req: Request, res: Response) {
    const take = Math.min(Number(req.query.take ?? 50), 200);
    const users = await listUsers(take);
    res.json({ users });
  },

  async adminUpdate(req: Request, res: Response) {
    const id = BigInt(req.params.id);
    const parsed = adminUpdateRoleSchema.safeParse(req.body ?? {});
    if (!parsed.success) return res.status(400).json({ message: "Invalid body", issues: parsed.error.issues });

    const user = await adminUpdateUser(id, parsed.data);
    res.json({ user });
  },
};
