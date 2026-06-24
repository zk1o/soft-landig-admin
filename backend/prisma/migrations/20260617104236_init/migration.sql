-- AlterTable
ALTER TABLE "companies" ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "company_stages" ADD COLUMN     "completed_at" TIMESTAMP(3),
ADD COLUMN     "started_at" TIMESTAMP(3),
ALTER COLUMN "status" SET DEFAULT 'LOCKED',
ALTER COLUMN "progress" SET DEFAULT 0;

-- AlterTable
ALTER TABLE "company_tasks" ADD COLUMN     "admin_note" TEXT,
ADD COLUMN     "assigned_employee_id" INTEGER,
ADD COLUMN     "completed_at" TIMESTAMP(3),
ADD COLUMN     "requires_documents" INTEGER DEFAULT 1,
ADD COLUMN     "requires_license" INTEGER DEFAULT 0,
ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "stages" ADD COLUMN     "is_active" INTEGER DEFAULT 1,
ALTER COLUMN "weight" SET DEFAULT 25;

-- AlterTable
ALTER TABLE "tasks" ALTER COLUMN "required" SET DEFAULT 1,
ALTER COLUMN "task_order" SET DEFAULT 1,
ALTER COLUMN "is_active" SET DEFAULT 1;
