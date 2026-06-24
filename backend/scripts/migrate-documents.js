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

    console.log("Migrating task_required_documents...");

    const requiredDocs = await getAll(`
      SELECT *
      FROM task_required_documents
    `);

    for (const doc of requiredDocs) {

      await prisma.taskRequiredDocument.create({
        data: {
          id: doc.id,
          task_id: doc.task_id,
          document_name: doc.document_name,
          document_name_ar: doc.document_name_ar || null,
          is_required: doc.is_required
        }
      });

    }

    console.log(
      `✅ ${requiredDocs.length} task required documents migrated`
    );

    console.log("Migrating task_documents...");

    const taskDocs = await getAll(`
      SELECT *
      FROM task_documents
    `);

    for (const doc of taskDocs) {

      await prisma.taskDocument.create({
        data: {
          id: doc.id,
          company_task_id: doc.company_task_id,
          file_name: doc.file_name,
          file_url: doc.file_url,
          status: doc.status,
          uploaded_by: doc.uploaded_by,
          uploaded_at: doc.uploaded_at
            ? new Date(doc.uploaded_at)
            : null,
          reviewed_by: doc.reviewed_by,
          reviewed_at: doc.reviewed_at
            ? new Date(doc.reviewed_at)
            : null,
          rejection_reason: doc.rejection_reason,
          required_document_name:
            doc.required_document_name
        }
      });

    }

    console.log(
      `✅ ${taskDocs.length} task documents migrated`
    );

    console.log("🎉 Documents migration completed");

  } catch (err) {

    console.error(err);

  } finally {

    sqlite.close();
    await prisma.$disconnect();

  }
}

migrate();