// Configuracion de CORS
import type { CorsOptions } from "cors";
import { isProd } from "./env.js";

export const corsOptions: CorsOptions = {
  origin: isProd ? true : true, // luego puedes poner: ["http://localhost:5173"]
  credentials: true,
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};