// Arranque del servidor
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { startAutomaticSlotSyncJob } from "./jobs/slotSync.job.js";

const app = createApp();
startAutomaticSlotSyncJob();

app.listen(Number(env.PORT), () => {
  console.log(`✅ Backend running on http://localhost:${env.PORT}`);
});
