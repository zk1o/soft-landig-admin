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

    console.log("Migrating companies...");

    const companies = await getAll(`
      SELECT * FROM companies
    `);

    for (const company of companies) {
      await prisma.company.create({
        data: {
          id: company.id,
          name: company.name,
          manager_name: company.manager_name,
          country: company.country,
          sector_id: company.sector_id,
          description: company.description,
          logo_url: company.logo_url,
          branches_count:
            company.branches_count &&
            !isNaN(company.branches_count)
            ? Number(company.branches_count)
            : null,
          phone: company.phone,
          email: company.email,
          assigned_employee_id: company.assigned_employee_id,
          status: company.status,
          created_at: company.created_at
            ? new Date(company.created_at)
            : null
        }
      });
    }

    console.log(`✅ ${companies.length} companies migrated`);

    console.log("Migrating users...");

    const users = await getAll(`
      SELECT * FROM users
    `);

    for (const user of users) {
      await prisma.user.create({
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
          password: user.password,
          role: user.role,
          company_id: null, // We will link users to companies later
          status: user.status,
          created_at: user.created_at
            ? new Date(user.created_at)
            : null
        }
      });
    }

    console.log(`✅ ${users.length} users migrated`);

    console.log("Migrating founders...");

    const founders = await getAll(`
      SELECT * FROM founders
    `);

    for (const founder of founders) {
      await prisma.founder.create({
        data: {
          id: founder.id,
          company_id: founder.company_id,
          full_name: founder.full_name
        }
      });
    }

    console.log(`✅ ${founders.length} founders migrated`);

    console.log("🎉 Done");

  } catch (err) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
    sqlite.close();
  }
  console.log("Migrating company stages...");

const companyStages = await getAll(`
  SELECT * FROM company_stages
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

console.log(`✅ ${companyStages.length} company stages migrated`);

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

console.log(`✅ ${companyTasks.length} company tasks migrated`);
}

migrate();