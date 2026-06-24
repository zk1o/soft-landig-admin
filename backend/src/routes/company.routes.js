const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const prisma = require('../../prisma/prisma');
const authMiddleware = require("../middleware/authMiddleware");
const checkOwnership = require("../middleware/ownership");

const {
  createCompany,
  getCompanyById,
  updateCompany,
  submitCompany,
  getAllCompanies,
  approveCompany,
  rejectCompany,
  needsCompletionCompany
} = require("../controllers/company.controller");

// CREATE
router.post("/", authMiddleware, createCompany);

// ASSIGN EMPLOYEE
router.put('/assign/:id', authMiddleware, async (req, res) => {
  try {
    // L-02: only ADMIN may reassign companies to employees
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const companyId = parseInt(req.params.id);
    const { assigned_employee_id } = req.body;

    await prisma.company.update({
      where: { id: companyId },
      data: { assigned_employee_id: assigned_employee_id || null }
    });

    res.json({
      success: true,
      message: 'Employee assigned'
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// UPDATE COMPANY
router.put("/:id", authMiddleware, updateCompany);

// SUBMIT COMPANY
router.put("/:id/submit", authMiddleware, checkOwnership, submitCompany);

// GET ALL COMPANIES
router.get("/", authMiddleware, getAllCompanies);

// APPROVE COMPANY
router.put("/:id/approve", authMiddleware, approveCompany);

// REJECT COMPANY
router.put("/:id/reject", authMiddleware, rejectCompany);

// NEEDS COMPLETION
router.put("/:id/needs-completion", authMiddleware, needsCompletionCompany);

// 📌 GET COMPANY STAGES
router.get('/:companyId/stages', authMiddleware, async (req, res) => {
  try {
    const companyId = parseInt(req.params.companyId);

    const stages = await prisma.companyStage.findMany({
      where: { company_id: companyId },
      orderBy: {
        stage: {
          stage_order: 'asc'
        }
      },
      include: {
        stage: {
          select: {
            name: true,
            name_ar: true,
            stage_order: true
          }
        }
      }
    });

    const formattedStages = stages.map(s => ({
      ...s,
      stage_name: s.stage.name,
      stage_name_ar: s.stage.name_ar || s.stage.name
    }));

    res.json({
      success: true,
      stages: formattedStages
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      error: JSON.stringify(error),
      message: error.message
    });
  }
});

// 📌 GET COMPANY TASKS
router.get('/:companyId/tasks', authMiddleware, async (req, res) => {
  try {
    const companyId = parseInt(req.params.companyId);

    const tasks = await prisma.companyTask.findMany({
      where: { company_id: companyId },
      include: {
        task: {
          select: {
            title: true,
            title_ar: true
          }
        }
      }
    });

    console.log("COMPANY TASKS:");
    console.log(tasks);

    res.json({
      success: true,
      tasks
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      error: JSON.stringify(error),
      message: error.message
    });
  }
});

// GET COMPANY PROGRESS
router.get("/:companyId/progress", authMiddleware, async (req, res) => {
  try {
    const companyId = parseInt(req.params.companyId);

    const stages = await prisma.companyStage.findMany({
      where: { company_id: companyId },
      include: {
        stage: {
          select: { stage_order: true }
        }
      }
    });

    const totalStages = stages.length;
    const completedStages = stages.filter(s => s.status === "COMPLETED").length;
    const progress = totalStages === 0 ? 0 : Math.round((completedStages / totalStages) * 100);

    res.json({ progress });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Error calculating progress"
    });
  }
});

// 📌 UPLOAD TASK DOCUMENTS
router.post("/tasks/:taskId/upload", authMiddleware, upload.array("files"), async (req, res) => {
  try {
    console.log("UPLOAD ROUTE HIT");
    console.log("TASK ID =", req.params.taskId);
    
    const taskId = parseInt(req.params.taskId);
    const requiredDocumentNames = req.body.required_document_name || [];
    const documentNames = Array.isArray(requiredDocumentNames) ? requiredDocumentNames : [requiredDocumentNames];

    console.log("TASK ID =", taskId);
    console.log("USER =", req.user);

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: "File is required"
      });
    }

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const fileUrl = `http://localhost:3000/uploads/${file.filename}`;
      const documentName = documentNames[i] || null;

      const existing = await prisma.taskDocument.findFirst({
        where: {
          company_task_id: taskId,
          required_document_name: documentName
        }
      });

      if (existing) {
        await prisma.taskDocument.update({
          where: { id: existing.id },
          data: {
            file_name: file.originalname,
            file_url: fileUrl,
            uploaded_by: req.user.id,
            uploaded_at: new Date(),
            status: 'PENDING',
            rejection_reason: null,
            reviewed_by: null,
            reviewed_at: null
          }
        });
      } else {
        await prisma.taskDocument.create({
          data: {
            company_task_id: taskId,
            file_name: file.originalname,
            file_url: fileUrl,
            uploaded_by: req.user.id,
            required_document_name: documentName
          }
        });
      }
    }

    // Update task status
    await prisma.companyTask.update({
      where: { id: taskId },
      data: { status: 'UNDER_REVIEW' }
    });

    // Notify admins
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' }
    });

    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map(admin => ({
          user_id: admin.id,
          message: `documentUploadedDesc|${req.user.company_name}`,
          type: 'DOCUMENT',
          is_read: 0
        }))
      });
    }

    return res.json({
      message: "Files uploaded successfully",
      filesCount: req.files.length
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Server error"
    });
  }
});

// GET TASK DETAILS
router.get("/tasks/:id", async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);

    const row = await prisma.companyTask.findUnique({
      where: { id: taskId },
      include: {
        task: {
          select: {
            title: true,
            title_ar: true,
            description: true,
            description_ar: true,
            task_type: true
          }
        }
      }
    });

    if (!row) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    console.log(row);

    const docs = await prisma.$queryRaw`
      SELECT
        trd.document_name,
        trd.document_name_ar,
        td.status,
        td.rejection_reason
      FROM task_required_documents trd
      LEFT JOIN task_documents td
        ON td.required_document_name = trd.document_name
        AND td.company_task_id = ${row.id}
      WHERE trd.task_id = ${row.task_id}
    `;

    res.json({
      id: row.id,
      title: row.task.title,
      title_ar: row.task.title_ar,
      status: row.status,
      description: row.task.description || "Complete all required documents for this task.",
      description_ar: row.task.description_ar,
      requiredDocuments: row.task.task_type === "file"
        ? [{
            document_name: row.task.title,
            document_name_ar: row.task.title_ar,
            status: row.status,
            rejection_reason: null
          }]
        : docs.map(d => ({
            document_name: d.document_name,
            document_name_ar: d.document_name_ar,
            status: d.status || "PENDING",
            rejection_reason: d.rejection_reason
          }))
    });

  } catch (error) {
    console.error(error);
    res.status(500).json(error);
  }
});

// BULK UPLOAD (legacy route)
router.post("/tasks/upload", upload.array("files"), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: "No file uploaded"
      });
    }

    const companyTaskId = parseInt(req.body.company_task_id);
    const requiredDocumentNames = req.body.required_document_name || [];

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      await prisma.taskDocument.create({
        data: {
          company_task_id: companyTaskId,
          file_name: file.originalname,
          file_url: `/uploads/${file.filename}`,
          required_document_name: requiredDocumentNames[i] || null
        }
      });
    }

    res.json({
      message: "Files uploaded successfully",
      filesCount: req.files.length
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error"
    });
  }
});

// UPDATE TASK STATUS
router.put("/tasks/:id/status", authMiddleware, async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const { status } = req.body;

    await prisma.companyTask.update({
      where: { id: taskId },
      data: { status }
    });

    // Fetch current task
    const task = await prisma.companyTask.findUnique({
      where: { id: taskId }
    });

    if (!task) {
      return res.status(500).json({
        message: "Task fetch failed"
      });
    }

    // Check remaining tasks in same stage
    const tasks = await prisma.companyTask.findMany({
      where: { company_stage_id: task.company_stage_id }
    });

    const allCompleted = tasks.every(t => t.status === "COMPLETED");

    // If all completed
    if (allCompleted) {
      // Complete stage
      await prisma.companyStage.update({
        where: { id: task.company_stage_id },
        data: { status: 'COMPLETED' }
      });

      // Find next stage
      const currentStage = await prisma.companyStage.findUnique({
        where: { id: task.company_stage_id },
        include: { stage: { select: { stage_order: true } } }
      });

      const nextStage = await prisma.companyStage.findFirst({
        where: {
          company_id: task.company_id,
          stage: {
            stage_order: {
              gt: currentStage.stage.stage_order
            }
          }
        },
        include: { stage: true },
        orderBy: { stage: { stage_order: 'asc' } }
      });

      if (nextStage) {
        // Open next stage
        await prisma.companyStage.update({
          where: { id: nextStage.id },
          data: { status: 'IN_PROGRESS' }
        });
      } else {
        // No more stages => all completed
        await prisma.company.update({
          where: { id: task.company_id },
          data: { status: 'APPROVED' }
        });
      }
    }

    res.json({
      message: "Task status updated"
    });

  } catch (error) {
    console.error(error);
    res.status(500).json(error);
  }
});

// ADMIN UPDATE TASK STATUS
router.put("/admin/tasks/:id/status", authMiddleware, async (req, res) => {
  try {
    // admin only
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    const taskId = parseInt(req.params.id);
    const { status } = req.body;

    await prisma.companyTask.update({
      where: { id: taskId },
      data: { status }
    });

    res.json({
      message: "Task updated manually ✅"
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Update failed"
    });
  }
});

// ─────────────────────────────────────────────
// GET COMPANY NOTIFICATIONS
// ─────────────────────────────────────────────
router.get("/notifications", authMiddleware, async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { user_id: req.user.id },
      orderBy: { created_at: 'desc' }
    });

    res.json({
      success: true,
      notifications
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications"
    });
  }
});

// ─────────────────────────────────────────────
// GET COMPANY LICENSES
// ─────────────────────────────────────────────
router.get("/licenses", authMiddleware, async (req, res) => {
  try {
    const licenses = await prisma.taskDocument.findMany({
      where: {
        is_final_license: 1,
        companyTask: {
          company_id: req.user.company_id
        }
      },
      orderBy: { uploaded_at: 'desc' },
      include: {
        companyTask: {
          include: {
            task: {
              select: { title: true }
            }
          }
        }
      }
    });

    const formattedLicenses = licenses.map(l => ({
      id: l.id,
      file_name: l.file_name,
      file_url: l.file_url,
      uploaded_at: l.uploaded_at,
      license_name: l.companyTask?.task?.title
    }));

    res.json({
      success: true,
      licenses: formattedLicenses
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch licenses"
    });
  }
});

// GET BY ID
router.get("/:id", authMiddleware, checkOwnership, getCompanyById);

// Mark all notifications as read
router.put("/notifications/read", authMiddleware, async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { user_id: req.user.id },
      data: { is_read: 1 }
    });

    res.json({ success: true });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Database error"
    });
  }
});

// GET UNREAD NOTIFICATIONS COUNT
router.get("/notifications/unread-count", authMiddleware, async (req, res) => {
  try {
    const count = await prisma.notification.count({
      where: {
        user_id: req.user.id,
        is_read: 0
      }
    });

    res.json({
      success: true,
      count
    });

  } catch (error) {
    res.status(500).json({
      success: false
    });
  }
});

module.exports = router;