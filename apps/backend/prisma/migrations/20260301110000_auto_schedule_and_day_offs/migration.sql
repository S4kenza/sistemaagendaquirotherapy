-- Automatic schedule rules and day off exceptions

ALTER TABLE "allowed_slots"
ADD COLUMN "is_auto_generated" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "schedule_rules" (
    "id" BIGSERIAL NOT NULL,
    "weekday" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "start_minute" INTEGER NOT NULL DEFAULT 540,
    "end_minute" INTEGER NOT NULL DEFAULT 1020,
    "slot_duration_min" INTEGER NOT NULL DEFAULT 30,
    "timezone" TEXT NOT NULL DEFAULT 'America/Guayaquil',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_rules_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "schedule_rules_weekday_key" ON "schedule_rules"("weekday");

CREATE TABLE "day_offs" (
    "id" BIGSERIAL NOT NULL,
    "date" DATE NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "day_offs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "day_offs_date_key" ON "day_offs"("date");
