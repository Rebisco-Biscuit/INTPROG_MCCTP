-- Grades and competencies: per-program setup, current results, and two
-- append-only histories. The competency tables hold no data before this.

-- CreateEnum
CREATE TYPE "assessment_method_enum" AS ENUM ('WRITTEN', 'PRACTICAL', 'ORAL');

-- CreateEnum
CREATE TYPE "competency_change_enum" AS ENUM ('CREATED', 'EDITED', 'RETIRED', 'REACTIVATED', 'REORDERED', 'DELETED');

-- CreateEnum
CREATE TYPE "competency_entity_enum" AS ENUM ('COMPETENCY', 'OUTCOME');

-- AlterTable
ALTER TABLE "competency" ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "source_reference" VARCHAR(200),
ADD COLUMN     "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updated_by" UUID;

-- AlterTable
ALTER TABLE "learning_outcome" ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updated_by" UUID;

-- AlterTable
ALTER TABLE "trainee_outcome_status" ADD COLUMN     "assessment_method" "assessment_method_enum",
ADD COLUMN     "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "competency_setup_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "program_id" UUID NOT NULL,
    "entity_type" "competency_entity_enum" NOT NULL,
    "entity_id" UUID NOT NULL,
    "change_type" "competency_change_enum" NOT NULL,
    "old_values" JSONB,
    "new_values" JSONB,
    "changed_by" UUID NOT NULL,
    "changed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competency_setup_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outcome_assessment_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "enrollment_id" UUID NOT NULL,
    "learning_outcome_id" UUID NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "status" "outcome_status_enum" NOT NULL,
    "assessment_method" "assessment_method_enum",
    "date_checked" DATE NOT NULL,
    "remarks" TEXT,
    "reason" TEXT,
    "assessed_by" UUID NOT NULL,
    "assessed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "outcome_assessment_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_competency_setup_history_program" ON "competency_setup_history"("program_id", "changed_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "outcome_assessment_history_attempt_key" ON "outcome_assessment_history"("enrollment_id", "learning_outcome_id", "attempt_number");

-- CreateIndex
CREATE UNIQUE INDEX "competency_program_id_competency_code_key" ON "competency"("program_id", "competency_code");

-- CreateIndex
CREATE UNIQUE INDEX "learning_outcome_competency_id_outcome_number_key" ON "learning_outcome"("competency_id", "outcome_number");

-- CreateIndex
CREATE UNIQUE INDEX "trainee_outcome_status_enrollment_id_learning_outcome_id_key" ON "trainee_outcome_status"("enrollment_id", "learning_outcome_id");

-- AddForeignKey
ALTER TABLE "competency" ADD CONSTRAINT "competency_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "competency_setup_history" ADD CONSTRAINT "competency_setup_history_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "competency_setup_history" ADD CONSTRAINT "competency_setup_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "outcome_assessment_history" ADD CONSTRAINT "outcome_assessment_history_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "outcome_assessment_history" ADD CONSTRAINT "outcome_assessment_history_learning_outcome_id_fkey" FOREIGN KEY ("learning_outcome_id") REFERENCES "learning_outcome"("learning_outcome_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "outcome_assessment_history" ADD CONSTRAINT "outcome_assessment_history_assessed_by_fkey" FOREIGN KEY ("assessed_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "learning_outcome" ADD CONSTRAINT "learning_outcome_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;


-- The three TESDA categories, added only where they are missing.
INSERT INTO "competency_category" ("category_name")
SELECT v.name::"competency_category_enum"
FROM (VALUES ('BASIC'), ('COMMON'), ('CORE')) AS v(name)
WHERE NOT EXISTS (
    SELECT 1 FROM "competency_category" c
    WHERE c."category_name" = v.name::"competency_category_enum"
);

-- Row level security, as for every table in "public".
ALTER TABLE "competency_setup_history" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "outcome_assessment_history" ENABLE ROW LEVEL SECURITY;
