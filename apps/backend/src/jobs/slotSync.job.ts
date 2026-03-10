import { syncAutomaticSlots } from "../modules/slots/slots.service.js";

const SLOT_SYNC_INTERVAL_MS = 30 * 60 * 1000;

export function startAutomaticSlotSyncJob() {
  let running = false;

  const runSync = async () => {
    if (running) return;
    running = true;

    try {
      const result = await syncAutomaticSlots();
      if (result.created > 0 || result.removed > 0) {
        console.log(`[slots] sync created=${result.created} removed=${result.removed}`);
      }
    } catch (error) {
      console.error("[slots] automatic sync failed", error);
    } finally {
      running = false;
    }
  };

  void runSync();

  return setInterval(() => {
    void runSync();
  }, SLOT_SYNC_INTERVAL_MS);
}
