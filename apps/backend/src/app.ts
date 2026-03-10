// Configuracion de Express
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import { bigintJsonMiddleware } from "./middlewares/bigint-json.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";

import { authRoutes } from "./modules/auth/auth.routes.js";
import { usersRoutes } from "./modules/users/users.routes.js";
import { slotsRoutes } from "./modules/slots/slots.routes.js";
import { requestsRoutes } from "./modules/requests/requests.routes.js";
import { googleRoutes } from "./modules/google/google.routes.js";
import { servicesRoutes } from "./modules/services/services.routes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(morgan("dev"));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(bigintJsonMiddleware);

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.use("/api/auth", authRoutes);
  app.use("/api/users", usersRoutes);
  app.use("/api/slots", slotsRoutes);
  app.use("/api/requests", requestsRoutes);
  app.use("/api/google", googleRoutes);
  app.use("/api/services", servicesRoutes);

  app.use(errorMiddleware);
  return app;
}