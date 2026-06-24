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

    console.log("Migrating sectors...");

    const sectors = await getAll(`
      SELECT * FROM sectors
    `);

    for (const sector of sectors) {
      await prisma.sector.create({
        data: {
          id: sector.id,
          name_en: sector.name_en,
          name_ar: sector.name_ar
        }
      });
    }

    console.log(`✅ ${sectors.length} sectors migrated`);

    console.log("Migrating stages...");

    const stages = await getAll(`
      SELECT * FROM stages
    `);

    for (const stage of stages) {
      await prisma.stage.create({
        data: {
          id: stage.id,
          name: stage.name,
          stage_order: stage.stage_order,
          weight: stage.weight,
          is_active: stage.is_active,
          description: stage.description || null,
          workflow_status: stage.workflow_status || null,
          name_ar: stage.name_ar || null,
          description_ar: stage.description_ar || null
        }
      });
    }

    console.log(`✅ ${stages.length} stages migrated`);

    console.log("Migrating tasks...");

    const tasks = await getAll(`
      SELECT * FROM tasks
    `);

    for (const task of tasks) {
      await prisma.task.create({
        data: {
          id: task.id,
          stage_id: task.stage_id,
          sector_id: task.sector_id,
          title: task.title,
          description: task.description,
          required: task.required,
          task_order: task.task_order,
          is_active: task.is_active,
          task_type: task.task_type || null,
          is_global: task.is_global || 0,
          title_ar: task.title_ar || null,
          description_ar: task.description_ar || null
        }
      });
    }

    console.log(`✅ ${tasks.length} tasks migrated`);

    console.log("🎉 Migration completed");

  } catch (err) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
    sqlite.close();
  }
}

migrate();