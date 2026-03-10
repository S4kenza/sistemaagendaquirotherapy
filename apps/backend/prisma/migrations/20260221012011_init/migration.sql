-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('USER', 'SECRETARY', 'ADMIN');

-- CreateEnum
CREATE TYPE "slot_status" AS ENUM ('OPEN', 'LOCKED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "request_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED_BY_USER');

-- CreateEnum
CREATE TYPE "token_provider" AS ENUM ('GOOGLE');

-- CreateTable
CREATE TABLE "users" (
    "id" BIGSERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "user_role" NOT NULL DEFAULT 'USER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "user_id" BIGINT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "id_number" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "birth_date" DATE,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "auth_sessions" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "refresh_token" TEXT NOT NULL,
    "user_agent" TEXT,
    "ip_address" TEXT,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),

    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_resets" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_resets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "services" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "duration_min" INTEGER NOT NULL DEFAULT 30,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "allowed_slots" (
    "id" BIGSERIAL NOT NULL,
    "created_by" BIGINT NOT NULL,
    "service_id" BIGINT,
    "start_at" TIMESTAMPTZ(6) NOT NULL,
    "end_at" TIMESTAMPTZ(6) NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'America/Guayaquil',
    "status" "slot_status" NOT NULL DEFAULT 'OPEN',
    "capacity" INTEGER NOT NULL DEFAULT 1,
    "public_note" TEXT,
    "internal_note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "allowed_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_requests" (
    "id" BIGSERIAL NOT NULL,
    "slot_id" BIGINT NOT NULL,
    "user_id" BIGINT NOT NULL,
    "status" "request_status" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT NOT NULL,
    "extra_data" JSONB NOT NULL DEFAULT '{}',
    "decided_by" BIGINT,
    "decided_at" TIMESTAMPTZ(6),
    "decision_note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_audit_log" (
    "id" BIGSERIAL NOT NULL,
    "request_id" BIGINT NOT NULL,
    "actor_user_id" BIGINT,
    "action" TEXT NOT NULL,
    "from_status" "request_status",
    "to_status" "request_status",
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "google_accounts" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "provider" "token_provider" NOT NULL DEFAULT 'GOOGLE',
    "google_email" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "google_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "google_tokens" (
    "id" BIGSERIAL NOT NULL,
    "google_account_id" BIGINT NOT NULL,
    "access_token" TEXT NOT NULL,
    "refresh_token" TEXT,
    "scope" TEXT,
    "token_type" TEXT,
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "google_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_mirrors" (
    "id" BIGSERIAL NOT NULL,
    "request_id" BIGINT NOT NULL,
    "google_account_id" BIGINT NOT NULL,
    "calendar_id" TEXT NOT NULL,
    "google_event_id" TEXT NOT NULL,
    "etag" TEXT,
    "html_link" TEXT,
    "status" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_mirrors_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_users_role" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_id_number_key" ON "user_profiles"("id_number");

-- CreateIndex
CREATE INDEX "idx_profiles_name" ON "user_profiles"("last_name", "first_name");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_refresh_token_key" ON "auth_sessions"("refresh_token");

-- CreateIndex
CREATE INDEX "idx_sessions_user" ON "auth_sessions"("user_id");

-- CreateIndex
CREATE INDEX "idx_sessions_expires" ON "auth_sessions"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "password_resets_token_hash_key" ON "password_resets"("token_hash");

-- CreateIndex
CREATE INDEX "idx_reset_user" ON "password_resets"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "services_name_key" ON "services"("name");

-- CreateIndex
CREATE INDEX "idx_slots_status_time" ON "allowed_slots"("status", "start_at");

-- CreateIndex
CREATE INDEX "idx_slots_created_by" ON "allowed_slots"("created_by");

-- CreateIndex
CREATE UNIQUE INDEX "uq_slot_unique_time" ON "allowed_slots"("start_at", "end_at", "service_id");

-- CreateIndex
CREATE INDEX "idx_requests_user" ON "appointment_requests"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_requests_status" ON "appointment_requests"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_requests_slot" ON "appointment_requests"("slot_id");

-- CreateIndex
CREATE INDEX "idx_audit_request" ON "appointment_audit_log"("request_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "uq_google_account_user" ON "google_accounts"("user_id", "provider");

-- CreateIndex
CREATE INDEX "idx_google_tokens_account" ON "google_tokens"("google_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "event_mirrors_request_id_key" ON "event_mirrors"("request_id");

-- CreateIndex
CREATE INDEX "idx_event_mirror_google_event" ON "event_mirrors"("google_event_id");

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_resets" ADD CONSTRAINT "password_resets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allowed_slots" ADD CONSTRAINT "allowed_slots_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allowed_slots" ADD CONSTRAINT "allowed_slots_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_requests" ADD CONSTRAINT "appointment_requests_slot_id_fkey" FOREIGN KEY ("slot_id") REFERENCES "allowed_slots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_requests" ADD CONSTRAINT "appointment_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_requests" ADD CONSTRAINT "appointment_requests_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_audit_log" ADD CONSTRAINT "appointment_audit_log_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "appointment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_audit_log" ADD CONSTRAINT "appointment_audit_log_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "google_accounts" ADD CONSTRAINT "google_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "google_tokens" ADD CONSTRAINT "google_tokens_google_account_id_fkey" FOREIGN KEY ("google_account_id") REFERENCES "google_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_mirrors" ADD CONSTRAINT "event_mirrors_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "appointment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_mirrors" ADD CONSTRAINT "event_mirrors_google_account_id_fkey" FOREIGN KEY ("google_account_id") REFERENCES "google_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================
-- AGENDA FINAL - EXTRAS SQL (Prisma no lo modela al 100%)
-- ============================================================

-- 1) ENUMS en Postgres (blindaje)
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('USER', 'SECRETARY', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE slot_status AS ENUM ('OPEN', 'LOCKED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE request_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED_BY_USER');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE token_provider AS ENUM ('GOOGLE');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 2) updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers updated_at
DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_user_profiles_updated_at ON user_profiles;
CREATE TRIGGER trg_user_profiles_updated_at
BEFORE UPDATE ON user_profiles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_allowed_slots_updated_at ON allowed_slots;
CREATE TRIGGER trg_allowed_slots_updated_at
BEFORE UPDATE ON allowed_slots
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_appointment_requests_updated_at ON appointment_requests;
CREATE TRIGGER trg_appointment_requests_updated_at
BEFORE UPDATE ON appointment_requests
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_google_tokens_updated_at ON google_tokens;
CREATE TRIGGER trg_google_tokens_updated_at
BEFORE UPDATE ON google_tokens
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_event_mirrors_updated_at ON event_mirrors;
CREATE TRIGGER trg_event_mirrors_updated_at
BEFORE UPDATE ON event_mirrors
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 3) Índice único parcial: 1 request activa por slot (PENDING/APPROVED)
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_request_per_slot
ON appointment_requests(slot_id)
WHERE status IN ('PENDING', 'APPROVED');

-- 4) Enforce: solo SECRETARY/ADMIN crean slots
CREATE OR REPLACE FUNCTION enforce_slot_creator_role()
RETURNS TRIGGER AS $$
DECLARE r user_role;
BEGIN
  SELECT role INTO r FROM users WHERE id = NEW.created_by;
  IF r NOT IN ('SECRETARY', 'ADMIN') THEN
    RAISE EXCEPTION 'Solo SECRETARY o ADMIN pueden crear allowed_slots';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_slot_creator_role ON allowed_slots;
CREATE TRIGGER trg_enforce_slot_creator_role
BEFORE INSERT OR UPDATE OF created_by ON allowed_slots
FOR EACH ROW EXECUTE FUNCTION enforce_slot_creator_role();

-- 5) Lock/Unlock slot al aprobar/rechazar/cancelar
CREATE OR REPLACE FUNCTION lock_slot_on_approve()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'APPROVED' AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    UPDATE allowed_slots
      SET status = 'LOCKED'
    WHERE id = NEW.slot_id AND status = 'OPEN';
  END IF;

  IF NEW.status IN ('REJECTED', 'CANCELLED_BY_USER') AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    UPDATE allowed_slots s
      SET status = 'OPEN'
    WHERE s.id = NEW.slot_id
      AND NOT EXISTS (
        SELECT 1 FROM appointment_requests r
        WHERE r.slot_id = s.id
          AND r.status IN ('PENDING', 'APPROVED')
      )
      AND s.status <> 'CANCELLED';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_lock_slot_on_approve ON appointment_requests;
CREATE TRIGGER trg_lock_slot_on_approve
AFTER UPDATE OF status ON appointment_requests
FOR EACH ROW EXECUTE FUNCTION lock_slot_on_approve();

-- 6) Auditoría automática
CREATE OR REPLACE FUNCTION audit_appointment_requests()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO appointment_audit_log (request_id, actor_user_id, action, from_status, to_status, metadata)
    VALUES (NEW.id, NEW.user_id, 'CREATED', NULL, NEW.status, jsonb_build_object('reason', NEW.reason));
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
      INSERT INTO appointment_audit_log (request_id, actor_user_id, action, from_status, to_status, metadata)
      VALUES (
        NEW.id,
        COALESCE(NEW.decided_by, NEW.user_id),
        CASE
          WHEN NEW.status = 'APPROVED' THEN 'APPROVED'
          WHEN NEW.status = 'REJECTED' THEN 'REJECTED'
          WHEN NEW.status = 'CANCELLED_BY_USER' THEN 'CANCELLED'
          ELSE 'STATUS_CHANGED'
        END,
        OLD.status,
        NEW.status,
        '{}'::jsonb
      );
    ELSE
      INSERT INTO appointment_audit_log (request_id, actor_user_id, action, from_status, to_status, metadata)
      VALUES (NEW.id, COALESCE(NEW.decided_by, NEW.user_id), 'UPDATED', OLD.status, NEW.status, '{}'::jsonb);
    END IF;

    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_appointment_requests ON appointment_requests;
CREATE TRIGGER trg_audit_appointment_requests
AFTER INSERT OR UPDATE ON appointment_requests
FOR EACH ROW EXECUTE FUNCTION audit_appointment_requests();