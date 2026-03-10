export type CreateRequestDto = {
  serviceId: string;
  slotId: string;
  reason: string;
  extraData?: Record<string, unknown>;
};
