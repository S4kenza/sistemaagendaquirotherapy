import { Prisma, PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function parseDateKey(dateKey: string) {
  return new Date(`${dateKey}T00:00:00.000Z`);
}

function addUtcDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function guayaquilDateTimeFromKey(dateKey: string, minuteOfDay: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  return new Date(Date.UTC(year, month - 1, day, hour + 5, minute, 0, 0));
}

function dob(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day));
}

async function createUser(input: {
  email: string;
  password: string;
  role: "ADMIN" | "SECRETARY" | "USER";
  firstName: string;
  lastName: string;
  idNumber: string;
  phone?: string;
  address?: string;
  birthDate?: Date | null;
  notes?: string | null;
  isActive?: boolean;
}) {
  return prisma.user.create({
    data: {
      email: input.email,
      passwordHash: hashPassword(input.password),
      role: input.role,
      isActive: input.isActive ?? true,
      profile: {
        create: {
          firstName: input.firstName,
          lastName: input.lastName,
          idNumber: input.idNumber,
          phone: input.phone ?? null,
          address: input.address ?? null,
          birthDate: input.birthDate ?? null,
          notes: input.notes ?? null,
        },
      },
    },
    include: { profile: true },
  });
}

async function main() {
  console.log("Seeding demo data...");

  // Cleanup ordered by FK relations.
  await prisma.eventMirror.deleteMany();
  await prisma.googleToken.deleteMany();
  await prisma.googleAccount.deleteMany();
  await prisma.appointmentAuditLog.deleteMany();
  await prisma.appointmentRequest.deleteMany();
  await prisma.allowedSlot.deleteMany();
  await prisma.dayOff.deleteMany();
  await prisma.scheduleRule.deleteMany();
  await prisma.service.deleteMany();
  await prisma.passwordReset.deleteMany();
  await prisma.authSession.deleteMany();
  await prisma.userProfile.deleteMany();
  await prisma.user.deleteMany();

  await createUser({
    email: "admin@agenda.com",
    password: "Admin123!",
    role: "ADMIN",
    firstName: "Admin",
    lastName: "Principal",
    idNumber: "ADM-0001",
    phone: "0999000001",
    address: "Quito Centro",
    birthDate: dob(1988, 4, 12),
    notes: "Administrador principal de demo",
  });

  await createUser({
    email: "admin.ops@agenda.com",
    password: "Admin123!",
    role: "ADMIN",
    firstName: "Maria",
    lastName: "Ops",
    idNumber: "ADM-0002",
    phone: "0999000002",
    address: "Quito Norte",
    birthDate: dob(1990, 9, 3),
  });

  const secretaryMain = await createUser({
    email: "secretary@agenda.com",
    password: "Secretary123!",
    role: "SECRETARY",
    firstName: "Secre",
    lastName: "Agenda",
    idNumber: "SEC-0001",
    phone: "0988000001",
    address: "Recepcion Matriz",
    birthDate: dob(1993, 1, 25),
  });

  await createUser({
    email: "secretary.alt@agenda.com",
    password: "Secretary123!",
    role: "SECRETARY",
    firstName: "Patricia",
    lastName: "Lopez",
    idNumber: "SEC-0002",
    phone: "0988000002",
    address: "Sucursal Norte",
    birthDate: dob(1991, 7, 14),
  });

  const users = await Promise.all([
    createUser({
      email: "user@agenda.com",
      password: "User123!",
      role: "USER",
      firstName: "Usuario",
      lastName: "Demo",
      idNumber: "USR-0001",
      phone: "0977000001",
      address: "Guayaquil Centro",
      birthDate: dob(1998, 11, 6),
    }),
    createUser({
      email: "ana@agenda.com",
      password: "User123!",
      role: "USER",
      firstName: "Ana",
      lastName: "Perez",
      idNumber: "USR-0002",
      phone: "0977000002",
      address: "Guayaquil Norte",
      birthDate: dob(1997, 6, 19),
    }),
    createUser({
      email: "carlos@agenda.com",
      password: "User123!",
      role: "USER",
      firstName: "Carlos",
      lastName: "Mena",
      idNumber: "USR-0003",
      phone: "0977000003",
      address: "Duran",
      birthDate: dob(1985, 3, 8),
      notes: "Paciente cronico",
    }),
    createUser({
      email: "sofia@agenda.com",
      password: "User123!",
      role: "USER",
      firstName: "Sofia",
      lastName: "Ramos",
      idNumber: "USR-0004",
      phone: "0977000004",
      address: "Samborondon",
      birthDate: dob(2000, 12, 2),
    }),
    createUser({
      email: "jose@agenda.com",
      password: "User123!",
      role: "USER",
      firstName: "Jose",
      lastName: "Castro",
      idNumber: "USR-0005",
      phone: "0977000005",
      address: "Milagro",
      birthDate: dob(1995, 10, 30),
      isActive: false,
      notes: "Usuario inactivo para pruebas",
    }),
  ]);

  const services = await Promise.all([
    prisma.service.create({
      data: {
        name: "Consulta General",
        description: "Atencion medica general",
        durationMin: 30,
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        name: "Pediatria",
        description: "Atencion para ninos",
        durationMin: 30,
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        name: "Quiropractica",
        description: "Atencion quiropractica y ajuste postural",
        durationMin: 30,
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        name: "Cardiologia",
        description: "Consulta especializada cardiaca",
        durationMin: 30,
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        name: "Laboratorio",
        description: "Toma de muestras",
        durationMin: 30,
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        name: "Telemedicina",
        description: "Atencion virtual",
        durationMin: 30,
        isActive: false,
      },
    }),
  ]);

  const tz = "America/Guayaquil";

  const slotPool: Array<{
    id: bigint;
    startAt: Date;
    endAt: Date;
    serviceId: bigint | null;
    status: "OPEN" | "LOCKED" | "CANCELLED";
  }> = [];

  await prisma.scheduleRule.createMany({
    data: [
      { weekday: 0, isActive: false, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: 30, timezone: tz },
      { weekday: 1, isActive: true, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: 30, timezone: tz },
      { weekday: 2, isActive: true, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: 30, timezone: tz },
      { weekday: 3, isActive: true, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: 30, timezone: tz },
      { weekday: 4, isActive: true, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: 30, timezone: tz },
      { weekday: 5, isActive: true, startMinute: 9 * 60, endMinute: 17 * 60, slotDurationMin: 30, timezone: tz },
      { weekday: 6, isActive: true, startMinute: 8 * 60, endMinute: 20 * 60, slotDurationMin: 30, timezone: tz },
    ],
  });

  const today = new Date();
  const todayKey = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: tz,
  })
    .formatToParts(today)
    .reduce(
      (acc, part) => {
        if (part.type === "year" || part.type === "month" || part.type === "day") acc[part.type] = part.value;
        return acc;
      },
      {} as Record<string, string>
    );

  const startDate = parseDateKey(`${todayKey.year}-${todayKey.month}-${todayKey.day}`);
  const dayOffDate = addUtcDays(startDate, 10);

  await prisma.dayOff.createMany({
    data: [
      { date: dayOffDate, reason: "Mantenimiento general" },
      { date: addUtcDays(startDate, 18), reason: "Capacitacion del personal" },
    ],
  });

  const scheduleRules = await prisma.scheduleRule.findMany({ orderBy: { weekday: "asc" } });
  const dayOffs = await prisma.dayOff.findMany();
  const blockedDates = new Set(dayOffs.map((item) => item.date.toISOString().slice(0, 10)));
  const primaryService = services[0];

  for (let offset = 0; offset < 24; offset += 1) {
    const day = addUtcDays(startDate, offset);
    const dateKey = day.toISOString().slice(0, 10);
    if (blockedDates.has(dateKey)) continue;

    const weekday = new Date(`${dateKey}T12:00:00.000Z`).getUTCDay();
    const rule = scheduleRules.find((item) => item.weekday === weekday);
    if (!rule?.isActive) continue;

    for (let minute = rule.startMinute; minute + rule.slotDurationMin <= rule.endMinute; minute += rule.slotDurationMin) {
      const startAt = guayaquilDateTimeFromKey(dateKey, minute);
      const endAt = guayaquilDateTimeFromKey(dateKey, minute + rule.slotDurationMin);
      const created = await prisma.allowedSlot.create({
        data: {
          createdById: secretaryMain.id,
          serviceId: primaryService.id,
          startAt,
          endAt,
          timezone: tz,
          capacity: 1,
          status: "OPEN",
          publicNote: "Disponible segun horario automatico",
          internalNote: "[AUTO] Slot generado por seed",
          isAutoGenerated: true,
        },
      });

      slotPool.push({
        id: created.id,
        startAt,
        endAt,
        serviceId: created.serviceId,
        status: created.status,
      });
    }
  }

  async function createPendingRequest(input: {
    slotId: bigint;
    userId: bigint;
    reason: string;
    extraData?: Prisma.InputJsonValue;
  }) {
    return prisma.appointmentRequest.create({
      data: {
        slotId: input.slotId,
        userId: input.userId,
        reason: input.reason,
        status: "PENDING",
        extraData: input.extraData ?? {},
      },
    });
  }

  // Seed only free slots and pending requests; nothing starts agendado.
  const openSlots = slotPool.filter((s) => s.status === "OPEN");

  const requestSeeds = [];
  if (openSlots.length >= 4) {
    requestSeeds.push(
      await createPendingRequest({
        slotId: openSlots[0].id,
        userId: users[0].id,
        reason: "Dolor de garganta y fiebre",
        extraData: { sintomas: "fiebre, dolor", urgencia: "NORMAL" },
      })
    );

    requestSeeds.push(
      await createPendingRequest({
        slotId: openSlots[1].id,
        userId: users[1].id,
        reason: "Control anual",
        extraData: { antecedentes: "hipertension", urgencia: "BAJA" },
      })
    );

    requestSeeds.push(
      await createPendingRequest({
        slotId: openSlots[2].id,
        userId: users[2].id,
        reason: "Consulta de laboratorio",
        extraData: { urgencia: "NORMAL" },
      })
    );

    requestSeeds.push(
      await createPendingRequest({
        slotId: openSlots[3].id,
        userId: users[3].id,
        reason: "Seguimiento cardiologico",
        extraData: { especialidad: "cardiologia", urgencia: "MEDIA" },
      })
    );
  }

  const lockedWithoutRequest = 0;

  const statusCounts = await prisma.appointmentRequest.groupBy({
    by: ["status"],
    _count: { _all: true },
  });

  const slotCounts = await prisma.allowedSlot.groupBy({
    by: ["status"],
    _count: { _all: true },
  });

  console.log("Seed ready");
  console.log({
    credentials: {
      admin: "admin@agenda.com / Admin123!",
      adminOps: "admin.ops@agenda.com / Admin123!",
      secretary: "secretary@agenda.com / Secretary123!",
      secretaryAlt: "secretary.alt@agenda.com / Secretary123!",
      user: "user@agenda.com / User123!",
      user2: "ana@agenda.com / User123!",
      user3: "carlos@agenda.com / User123!",
      user4: "sofia@agenda.com / User123!",
      inactiveUser: "jose@agenda.com / User123!",
    },
    totals: {
      users: await prisma.user.count(),
      services: await prisma.service.count(),
      slots: await prisma.allowedSlot.count(),
      requests: await prisma.appointmentRequest.count(),
      requestSeeds: requestSeeds.length,
      lockedWithoutRequest,
    },
    slotByStatus: slotCounts.map((x) => ({ status: x.status, count: x._count._all })),
    requestByStatus: statusCounts.map((x) => ({ status: x.status, count: x._count._all })),
  });
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    // eslint-disable-next-line no-process-exit
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
