import { prisma } from "../../db/prisma.js";

const DEFAULT_TIMEZONE = "America/Guayaquil";
const LOOKAHEAD_DAYS = 62;
const DEFAULT_SLOT_DURATION_MIN = 30;
const DEFAULT_PUBLIC_NOTE = "Disponible segun horario automatico";
const AUTO_NOTE_PREFIX = "[AUTO]";
const UTC_OFFSET_FOR_GUAYAQUIL_HOURS = 5;

export type ScheduleRuleInput = {
  weekday: number;
  isActive: boolean;
  startMinute: number;
  endMinute: number;
  slotDurationMin: number;
};

const DEFAULT_RULES: ScheduleRuleInput[] = [
  { weekday: 0, isActive: false, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: DEFAULT_SLOT_DURATION_MIN },
  { weekday: 1, isActive: true, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: DEFAULT_SLOT_DURATION_MIN },
  { weekday: 2, isActive: true, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: DEFAULT_SLOT_DURATION_MIN },
  { weekday: 3, isActive: true, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: DEFAULT_SLOT_DURATION_MIN },
  { weekday: 4, isActive: true, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: DEFAULT_SLOT_DURATION_MIN },
  { weekday: 5, isActive: true, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: DEFAULT_SLOT_DURATION_MIN },
  { weekday: 6, isActive: true, startMinute: 8 * 60, endMinute: 20 * 60, slotDurationMin: DEFAULT_SLOT_DURATION_MIN },
];

function utcDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function parseDateKey(dateKey: string) {
  return new Date(`${dateKey}T00:00:00.000Z`);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function dateKeyInGuayaquil(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: DEFAULT_TIMEZONE,
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function guayaquilDateTimeFromKey(dateKey: string, minuteOfDay: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  return new Date(Date.UTC(year, month - 1, day, hour + UTC_OFFSET_FOR_GUAYAQUIL_HOURS, minute, 0, 0));
}

function weekdayFromDateKey(dateKey: string) {
  return new Date(`${dateKey}T12:00:00.000Z`).getUTCDay();
}

function slotKey(startAt: Date, endAt: Date, serviceId: bigint) {
  return `${startAt.toISOString()}|${endAt.toISOString()}|${serviceId.toString()}`;
}

function normalizeRule(rule: ScheduleRuleInput): ScheduleRuleInput {
  if (!Number.isInteger(rule.weekday) || rule.weekday < 0 || rule.weekday > 6) {
    throw new Error("weekday invalido");
  }
  if (!Number.isInteger(rule.startMinute) || rule.startMinute < 0 || rule.startMinute >= 24 * 60) {
    throw new Error("startMinute invalido");
  }
  if (!Number.isInteger(rule.endMinute) || rule.endMinute <= 0 || rule.endMinute > 24 * 60) {
    throw new Error("endMinute invalido");
  }
  if (rule.endMinute <= rule.startMinute) {
    throw new Error("La hora de fin debe ser mayor a la hora de inicio");
  }
  if (!Number.isInteger(rule.slotDurationMin) || rule.slotDurationMin <= 0) {
    throw new Error("slotDurationMin invalido");
  }

  return rule;
}

async function ensureDefaultService() {
  let service = await prisma.service.findFirst({
    where: { isActive: true },
    orderBy: { id: "asc" },
  });

  if (!service) {
    service = await prisma.service.findFirst({
      orderBy: { id: "asc" },
    });
  }

  if (!service) {
    service = await prisma.service.create({
      data: {
        name: "Consulta General",
        description: "Servicio base para slots automaticos",
        durationMin: DEFAULT_SLOT_DURATION_MIN,
        isActive: true,
      },
    });
  }

  return service;
}

async function ensureSchedulerOwnerId() {
  const owner =
    (await prisma.user.findFirst({
      where: { role: { in: ["SECRETARY", "ADMIN"] }, isActive: true },
      orderBy: { id: "asc" },
      select: { id: true },
    })) ??
    (await prisma.user.findFirst({
      orderBy: { id: "asc" },
      select: { id: true },
    }));

  if (!owner) {
    throw new Error("No existe un usuario para crear slots automaticos");
  }

  return owner.id;
}

export async function ensureDefaultScheduleRules() {
  const count = await prisma.scheduleRule.count();
  if (count > 0) return;

  await prisma.scheduleRule.createMany({
    data: DEFAULT_RULES.map((rule) => ({
      weekday: rule.weekday,
      isActive: rule.isActive,
      startMinute: rule.startMinute,
      endMinute: rule.endMinute,
      slotDurationMin: rule.slotDurationMin,
      timezone: DEFAULT_TIMEZONE,
    })),
  });
}

export async function syncAutomaticSlots() {
  await ensureDefaultScheduleRules();

  const [service, schedulerOwnerId] = await Promise.all([ensureDefaultService(), ensureSchedulerOwnerId()]);
  const todayKey = dateKeyInGuayaquil(new Date());
  const rangeStart = parseDateKey(todayKey);
  const rangeEnd = addDays(rangeStart, LOOKAHEAD_DAYS);

  const [rules, dayOffs, existingSlots] = await Promise.all([
    prisma.scheduleRule.findMany({ orderBy: { weekday: "asc" } }),
    prisma.dayOff.findMany({
      where: {
        date: {
          gte: rangeStart,
          lt: rangeEnd,
        },
      },
    }),
    prisma.allowedSlot.findMany({
      where: {
        isAutoGenerated: true,
        startAt: {
          gte: rangeStart,
          lt: rangeEnd,
        },
      },
      include: {
        requests: { select: { id: true } },
      },
    }),
  ]);

  const offDays = new Set(dayOffs.map((item) => utcDateKey(item.date)));
  const expected = new Map<
    string,
    {
      startAt: Date;
      endAt: Date;
      serviceId: bigint;
    }
  >();

  for (let offset = 0; offset < LOOKAHEAD_DAYS; offset += 1) {
    const day = addDays(rangeStart, offset);
    const dateKey = utcDateKey(day);
    if (offDays.has(dateKey)) continue;

    const weekday = weekdayFromDateKey(dateKey);
    const rule = rules.find((item) => item.weekday === weekday);
    if (!rule?.isActive) continue;

    for (let minute = rule.startMinute; minute + rule.slotDurationMin <= rule.endMinute; minute += rule.slotDurationMin) {
      const startAt = guayaquilDateTimeFromKey(dateKey, minute);
      const endAt = guayaquilDateTimeFromKey(dateKey, minute + rule.slotDurationMin);
      expected.set(slotKey(startAt, endAt, service.id), { startAt, endAt, serviceId: service.id });
    }
  }

  const existingByKey = new Map(existingSlots.map((slot) => [slotKey(slot.startAt, slot.endAt, slot.serviceId ?? service.id), slot]));

  const missing = Array.from(expected.entries())
    .filter(([key]) => !existingByKey.has(key))
    .map(([, value]) => ({
      createdById: schedulerOwnerId,
      serviceId: value.serviceId,
      startAt: value.startAt,
      endAt: value.endAt,
      timezone: DEFAULT_TIMEZONE,
      status: "OPEN" as const,
      capacity: 1,
      publicNote: DEFAULT_PUBLIC_NOTE,
      internalNote: `${AUTO_NOTE_PREFIX} Horario semanal`,
      isAutoGenerated: true,
    }));

  const removableIds = existingSlots.filter((slot) => {
    const key = slotKey(slot.startAt, slot.endAt, slot.serviceId ?? service.id);
    return !expected.has(key) && slot.requests.length === 0;
  });

  if (removableIds.length > 0) {
    await prisma.allowedSlot.deleteMany({
      where: {
        id: { in: removableIds.map((slot) => slot.id) },
      },
    });
  }

  if (missing.length > 0) {
    await prisma.allowedSlot.createMany({
      data: missing,
      skipDuplicates: true,
    });
  }

  return {
    created: missing.length,
    removed: removableIds.length,
  };
}

export async function listOpenSlots() {
  await syncAutomaticSlots();

  return prisma.allowedSlot.findMany({
    where: {
      status: "OPEN",
      requests: {
        none: {
          status: { in: ["PENDING", "APPROVED"] },
        },
      },
    },
    orderBy: { startAt: "asc" },
    include: { service: true },
    take: 500,
  });
}

export async function listScheduleConfig() {
  await ensureDefaultScheduleRules();

  const [rules, dayOffs] = await Promise.all([
    prisma.scheduleRule.findMany({ orderBy: { weekday: "asc" } }),
    prisma.dayOff.findMany({ orderBy: { date: "asc" } }),
  ]);

  return { rules, dayOffs };
}

export async function updateScheduleConfig(rules: ScheduleRuleInput[]) {
  const normalized = rules.map(normalizeRule);
  const weekdays = new Set(normalized.map((rule) => rule.weekday));
  if (weekdays.size !== 7) {
    throw new Error("Debes enviar exactamente 7 reglas, una por cada dia de la semana");
  }

  await prisma.$transaction(
    normalized.map((rule) =>
      prisma.scheduleRule.upsert({
        where: { weekday: rule.weekday },
        update: {
          isActive: rule.isActive,
          startMinute: rule.startMinute,
          endMinute: rule.endMinute,
          slotDurationMin: rule.slotDurationMin,
          timezone: DEFAULT_TIMEZONE,
        },
        create: {
          weekday: rule.weekday,
          isActive: rule.isActive,
          startMinute: rule.startMinute,
          endMinute: rule.endMinute,
          slotDurationMin: rule.slotDurationMin,
          timezone: DEFAULT_TIMEZONE,
        },
      })
    )
  );

  await syncAutomaticSlots();
  return listScheduleConfig();
}

export async function createDayOff(input: { date: string; reason?: string | null }) {
  const created = await prisma.dayOff.create({
    data: {
      date: parseDateKey(input.date),
      reason: input.reason ?? null,
    },
  });

  await syncAutomaticSlots();
  return created;
}

export async function deleteDayOff(id: bigint) {
  const deleted = await prisma.dayOff.delete({
    where: { id },
  });

  await syncAutomaticSlots();
  return deleted;
}
