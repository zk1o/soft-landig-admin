const sqlite3 = require("sqlite3").verbose();
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const sqlite = new sqlite3.Database("./database.db");

function getAll(query) {
  return new Promise((resolve, reject) => {
    sqlite.all(query, [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

async function migrate() {
  try {

    console.log("Migrating company stages...");

    const companyStages = await getAll(`
      SELECT *
    FROM company_stages
    WHERE stage_id IN (1,2,3,4)
    `);

    for (const stage of companyStages) {

      await prisma.companyStage.create({
        data: {
          id: stage.id,
          company_id: stage.company_id,
          stage_id: stage.stage_id,
          status: stage.status,
          progress: stage.progress,
          started_at: stage.started_at
            ? new Date(stage.started_at)
            : null,
          completed_at: stage.completed_at
            ? new Date(stage.completed_at)
            : null
        }
      });

    }

    console.log(
      `✅ ${companyStages.length} company stages migrated`
    );

    console.log("Migrating company tasks...");

    const companyTasks = await getAll(`
      SELECT * FROM company_tasks
    `);

    for (const task of companyTasks) {

      await prisma.companyTask.create({
        data: {
          id: task.id,
          company_id: task.company_id,
          task_id: task.task_id,
          company_stage_id: task.company_stage_id,
          status: task.status,
          requires_documents: task.requires_documents,
          requires_license: task.requires_license,
          assigned_employee_id: task.assigned_employee_id,
          admin_note: task.admin_note,
          completed_at: task.completed_at
            ? new Date(task.completed_at)
            : null
        }
      });

    }

    console.log(
      `✅ ${companyTasks.length} company tasks migrated`
    );

    console.log("🎉 Workflow migration completed");

  } catch (err) {

    console.error(err);

  } finally {

    await prisma.$disconnect();
    sqlite.close();

  }
}

migrate();