-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "description_ar" TEXT,
ADD COLUMN     "is_global" INTEGER DEFAULT 0,
ADD COLUMN     "task_type" TEXT,
ADD COLUMN     "title_ar" TEXT;
