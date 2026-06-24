const express = require('express');
const router = express.Router();
const prisma = require('../../prisma/prisma');
const { generateWorkflow, updateCompanyStatus } = require('../services/workflow.service');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require("../middleware/upload");

// ─── MIDDLEWARE: employee or admin only ───────────────────────────────────────
function employeeOrAdmin(req, res, next) {
  console.log('ROLE =', req.user.role);

  if (req.user.role !== 'EMPLOYEE' && req.user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  next();
}

// ─────────────────────────────────────────────────────────────────────────────
// DASHBOARD STATS
// ─────────────────────────────────────────────────────────────────────────────
router.get('/dashboard/stats', authMiddleware, employeeOrAdmin, async (req, res) => {
  try {
    console.log('USER:', req.user);
    const employeeId = req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    const companies = await prisma.company.findMany({
      where: isAdmin ? {} : { assigned_employee_id: employeeId },
      select: {
        id: true,
        status: true,
        name: true,
        assigned_employee_id: true
      }
    });

    const total = companies.length;
    const pending = companies.filter(c => ['UNDER_REVIEW', 'SUBMITTED'].includes(c.status)).length;
    const approved = companies.filter(c => c.status === 'APPROVED').length;
    const rejected = companies.filter(c => c.status === 'REJECTED').length;
    const needsCompletion = companies.filter(c => c.status === 'NEEDS_COMPLETION').length;
    const activeCompanies = companies.filter(c => c.status !== 'REJECTED').length;

    const stageStats = await prisma.stage.findMany({
      where: { is_active: 1 },
      orderBy: { stage_order: 'asc' },
      select: {
        id: true,
        name: true,
        name_ar: true,
        _count: {
          select: {
            companyStages: {
              where: { status: 'IN_PROGRESS' }
            }
          }
        }
      }
    });

    const formattedStageStats = stageStats.map(s => ({
      id: s.id,
      name: s.name,
      name_ar: s.name_ar,
      total: s._count.companyStages
    }));

    res.json({
      success: true,
      stats: {
        total,
        pending,
        approved,
        rejected,
        needsCompletion,
        activeCompanies
      },
      stageStats: formattedStageStats
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// REQUESTS LIST
// ─────────────────────────────────────────────────────────────────────────────
router.get('/requests', authMiddleware, employeeOrAdmin, async (req, res) => {
  try {
    const { status, search } = req.query;
    const employeeId = req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    const companies = await prisma.company.findMany({
      where: {
        ...(isAdmin ? {} : { assigned_employee_id: employeeId }),
        ...(status ? { status } : {}),
        ...(search ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { id: { equals: isNaN(parseInt(search)) ? undefined : parseInt(search) } }
          ]
        } : {})
      },
      orderBy: { created_at: 'desc' },
      include: {
        assigned_employee: {
          select: { name: true }
        },
        sector: {
          select: { name_en: true, name_ar: true }
        },
        companyStages: {
          where: { status: 'IN_PROGRESS' },
          take: 1,
          include: {
            stage: {
              select: { name: true, name_ar: true }
            }
          }
        }
      }
    });

    const requests = companies.map(c => ({
      id: c.id,
      company_name: c.name,
      status: c.status,
      created_at: c.created_at,
      assigned_employee_id: c.assigned_employee_id,
      assigned_employee_name: c.assigned_employee?.name,
      sector_name: c.sector?.name_en,
      sector_name_ar: c.sector?.name_ar,
      current_stage_name: c.companyStages[0]?.stage?.name,
      current_stage_name_ar: c.companyStages[0]?.stage?.name_ar
    }));

    res.json({ success: true, requests });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// REQUEST DETAILS
// ─────────────────────────────────────────────────────────────────────────────
router.get('/requests/:id', authMiddleware, employeeOrAdmin, async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    const company = await prisma.company.findUnique({
      where: { id: companyId },
      include: {
        sector: { select: { name_en: true } },
        assigned_employee: { select: { name: true } }
      }
    });

    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    const stages = await prisma.companyStage.findMany({
      where: { company_id: companyId },
      orderBy: { stage: { stage_order: 'asc' } },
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

    const tasks = await prisma.companyTask.findMany({
      where: { company_id: companyId },
      include: {
        task: {
          select: {
            title: true,
            title_ar: true,
            task_type: true
          }
        }
      }
    });

    const taskIds = tasks.map(t => t.id);

    const documents = taskIds.length > 0
      ? await prisma.taskDocument.findMany({
          where: { company_task_id: { in: taskIds } },
          include: {
            companyTask: {
              include: {
                task: { select: { title: true } },
                companyStage: {
                  include: {
                    stage: { select: { name: true } }
                  }
                }
              }
            }
          }
        })
      : [];

    const formattedDocuments = documents.map(d => ({
      id: d.id,
      file_name: d.file_name,
      file_url: d.file_url,
      status: d.status,
      uploaded_at: d.uploaded_at,
      rejection_reason: d.rejection_reason,
      company_task_id: d.company_task_id,
      company_id: d.companyTask?.company_id,
      task_title: d.companyTask?.task?.title,
      stage_name: d.companyTask?.companyStage?.stage?.name
    }));

    res.json({
      success: true,
      company,
      stages,
      tasks,
      documents: formattedDocuments
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// APPROVE REQUEST
// ─────────────────────────────────────────────────────────────────────────────
router.put('/requests/:id/approve', authMiddleware, employeeOrAdmin, async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    // S-04: verify ownership
    if (req.user.role !== 'ADMIN') {
      const company = await prisma.company.findUnique({
        where: { id: companyId },
        select: { assigned_employee_id: true }
      });

      if (!company) {
        return res.status(404).json({ success: false, message: 'Company not found' });
      }

      if (company.assigned_employee_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Not assigned to this company' });
      }
    }

    // تحديث الشركة
    await prisma.company.update({
      where: { id: companyId },
      data: { status: 'APPROVED' }
    });

    // تحديث التاسكات
    await prisma.companyTask.updateMany({
      where: { company_id: companyId },
      data: {
        status: 'COMPLETED',
        completed_at: new Date()
      }
    });

    // تحديث الستيج
    await prisma.companyStage.updateMany({
      where: { company_id: companyId },
      data: {
        status: 'COMPLETED',
        completed_at: new Date()
      }
    });

    // إشعار — CLIENT role only
    await prisma.notification.createMany({
      data: await prisma.user.findMany({
        where: {
          company_id: companyId,
          role: 'CLIENT'
        },
        select: { id: true }
      }).then(users => users.map(u => ({
        user_id: u.id,
        message: 'requestApprovedDesc',
        type: 'REQUEST_APPROVED',
        related_company_id: companyId
      })))
    });

    res.json({
      success: true,
      message: 'Request approved'
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// REJECT REQUEST
// ─────────────────────────────────────────────────────────────────────────────
router.put('/requests/:id/reject', authMiddleware, employeeOrAdmin, async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    // S-04: verify ownership
    if (req.user.role !== 'ADMIN') {
      const company = await prisma.company.findUnique({
        where: { id: companyId },
        select: { assigned_employee_id: true }
      });

      if (!company) {
        return res.status(404).json({ success: false, message: 'Company not found' });
      }

      if (company.assigned_employee_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Not assigned to this company' });
      }
    }

    await prisma.company.update({
      where: { id: companyId },
      data: { status: 'NEEDS_COMPLETION' }
    });

    // إشعار CLIENT
    await prisma.notification.createMany({
      data: await prisma.user.findMany({
        where: {
          company_id: companyId,
          role: 'CLIENT'
        },
        select: { id: true }
      }).then(users => users.map(u => ({
        user_id: u.id,
        message: 'Your request requires additional information. Please complete the required details and resubmit.',
        type: 'RESUBMISSION_REQUESTED',
        related_company_id: companyId
      })))
    });

    res.json({ success: true, message: 'Request rejected' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// REQUEST RESUBMISSION
// ─────────────────────────────────────────────────────────────────────────────
router.put('/requests/:id/resubmit', authMiddleware, employeeOrAdmin, async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    // S-04: verify ownership
    if (req.user.role !== 'ADMIN') {
      const company = await prisma.company.findUnique({
        where: { id: companyId },
        select: { assigned_employee_id: true }
      });

      if (!company) {
        return res.status(404).json({ success: false, message: 'Company not found' });
      }

      if (company.assigned_employee_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Not assigned to this company' });
      }
    }

    await prisma.company.update({
      where: { id: companyId },
      data: { status: 'NEEDS_COMPLETION' }
    });

    // إشعار CLIENT
    await prisma.notification.createMany({
      data: await prisma.user.findMany({
        where: {
          company_id: companyId,
          role: 'CLIENT'
        },
        select: { id: true }
      }).then(users => users.map(u => ({
        user_id: u.id,
        message: 'Please re-submit the required documents.',
        type: 'RESUBMISSION_REQUESTED',
        related_company_id: companyId
      })))
    });

    res.json({ success: true, message: 'Resubmission requested' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DOCUMENTS LIST
// ─────────────────────────────────────────────────────────────────────────────
router.get('/documents', authMiddleware, employeeOrAdmin, async (req, res) => {
  try {
    const { status, search } = req.query;
    const employeeId = req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    const documents = await prisma.taskDocument.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(search ? {
          OR: [
            { companyTask: { company: { name: { contains: search, mode: 'insensitive' } } } },
            { companyTask: { task: { title: { contains: search, mode: 'insensitive' } } } },
            { file_name: { contains: search, mode: 'insensitive' } }
          ]
        } : {}),
        ...(isAdmin ? {} : {
          companyTask: {
            company: { assigned_employee_id: employeeId }
          }
        })
      },
      orderBy: { uploaded_at: 'desc' },
      include: {
        companyTask: {
          include: {
            company: { select: { name: true, id: true } },
            task: { select: { title: true } },
            companyStage: {
              include: {
                stage: { select: { name: true } }
              }
            }
          }
        }
      }
    });

    const formattedDocs = documents.map(d => ({
      id: d.id,
      file_name: d.file_name,
      file_url: d.file_url,
      status: d.status,
      uploaded_at: d.uploaded_at,
      rejection_reason: d.rejection_reason,
      company_task_id: d.company_task_id,
      company_name: d.companyTask?.company?.name,
      company_id: d.companyTask?.company?.id,
      task_title: d.companyTask?.task?.title,
      stage_name: d.companyTask?.companyStage?.stage?.name
    }));

    res.json({ success: true, documents: formattedDocs });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// APPROVE DOCUMENT
// ─────────────────────────────────────────────────────────────────────────────
router.put('/documents/:id/approve', authMiddleware, employeeOrAdmin, async (req, res) => {
  try {
    const docId = parseInt(req.params.id);

    const doc = await prisma.taskDocument.findUnique({
      where: { id: docId },
      select: { status: true }
    });

    if (doc && ['APPROVED', 'NEEDS_RESUBMISSION'].includes(doc.status)) {
      return res.status(400).json({
        success: false,
        message: 'Document has already been reviewed.'
      });
    }

    await prisma.taskDocument.update({
      where: { id: docId },
      data: {
        status: 'APPROVED',
        reviewed_by: req.user.id,
        reviewed_at: new Date()
      }
    });

    const docWithRelations = await prisma.taskDocument.findUnique({
      where: { id: docId },
      include: {
        companyTask: {
          include: {
            company: { select: { id: true, name: true } },
            task: { select: { task_type: true } },
            companyStage: true
          }
        }
      }
    });

    if (!docWithRelations?.companyTask) {
      return res.json({ success: true, message: 'Document approved' });
    }

    const { companyTask } = docWithRelations;
    const approvedCount = await prisma.taskDocument.count({
      where: {
        company_task_id: companyTask.id,
        status: 'APPROVED'
      }
    });

    // إذا كان File -> يكفي أول ملف
    if (companyTask.task?.task_type === 'file') {
      await prisma.companyTask.update({
        where: { id: companyTask.id },
        data: { status: 'COMPLETED' }
      });

      const companyName = companyTask.company?.name || 'Unknown Company';

      await prisma.notification.createMany({
        data: await prisma.user.findMany({
          where: {
            company_id: companyTask.company_id,
            role: 'CLIENT'
          },
          select: { id: true }
        }).then(users => users.map(u => ({
          user_id: u.id,
          message: `Company "${companyName}" uploaded documents.`,
          type: 'DOCUMENT_APPROVED',
          related_company_id: companyTask.company_id
        })))
      });
    } else {
      // License: check if all required documents approved
      const requiredCount = await prisma.taskRequiredDocument.count({
        where: { task_id: companyTask.task_id }
      });

      if (approvedCount >= requiredCount) {
        console.log('All required documents approved. Waiting for final license upload.');
      }
    }

    // Check remaining tasks in stage
    const remainingTasks = await prisma.companyTask.count({
      where: {
        company_stage_id: companyTask.company_stage_id,
        status: { not: 'COMPLETED' }
      }
    });

    if (remainingTasks > 0) {
      return res.json({ success: true, message: 'Document approved' });
    }

    // Complete stage
    await prisma.companyStage.update({
      where: { id: companyTask.company_stage_id },
      data: { status: 'COMPLETED' }
    });

    const currentStage = await prisma.companyStage.findUnique({
      where: { id: companyTask.company_stage_id },
      select: { company_id: true, stage_id: true }
    });

    if (!currentStage) {
      return res.json({ success: true, message: 'Document approved' });
    }

    const nextStage = await prisma.companyStage.findFirst({
      where: {
        company_id: currentStage.company_id,
        stage: {
          stage_order: {
            gt: await prisma.stage.findUnique({
              where: { id: currentStage.stage_id },
              select: { stage_order: true }
            }).then(s => s?.stage_order || 0)
          }
        }
      },
      include: { stage: true },
      orderBy: { stage: { stage_order: 'asc' } }
    });

    if (!nextStage) {
      updateCompanyStatus(currentStage.company_id);
      return res.json({ success: true, message: 'Document approved' });
    }

    await prisma.companyStage.update({
      where: { id: nextStage.id },
      data: { status: 'IN_PROGRESS' }
    });

    updateCompanyStatus(currentStage.company_id);

    res.json({ success: true, message: 'Document approved' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// REJECT DOCUMENT
// ─────────────────────────────────────────────────────────────────────────────
router.put('/documents/:id/reject', authMiddleware, employeeOrAdmin, async (req, res) => {
  try {
    const docId = parseInt(req.params.id);
    const { reason } = req.body;

    await prisma.taskDocument.update({
      where: { id: docId },
      data: {
        status: 'REJECTED',
        reviewed_by: req.user.id,
        reviewed_at: new Date(),
        rejection_reason: reason || ''
      }
    });

    res.json({ success: true, message: 'Document rejected' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// REQUEST DOCUMENT RESUBMISSION
// ─────────────────────────────────────────────────────────────────────────────
router.put('/documents/:id/needs-resubmission', authMiddleware, employeeOrAdmin, async (req, res) => {
  try {
    const docId = parseInt(req.params.id);
    const { reason } = req.body;

    await prisma.taskDocument.update({
      where: { id: docId },
      data: {
        status: 'NEEDS_RESUBMISSION',
        reviewed_by: req.user.id,
        reviewed_at: new Date(),
        rejection_reason: reason || ''
      }
    });

    const row = await prisma.taskDocument.findUnique({
      where: { id: docId },
      include: {
        companyTask: {
          select: {
            company_id: true,
            id: true,
            company_stage_id: true
          }
        }
      }
    });

    if (!row?.companyTask) {
      return res.json({ success: true, message: 'Resubmission requested' });
    }

    // رجوع التاسك إلى Pending
    await prisma.companyTask.update({
      where: { id: row.companyTask.id },
      data: { status: 'PENDING' }
    });

    await prisma.companyStage.update({
      where: { id: row.companyTask.company_stage_id },
      data: { status: 'IN_PROGRESS' }
    });

    await prisma.company.update({
      where: { id: row.companyTask.company_id },
      data: { status: 'NEEDS_COMPLETION' }
    });

    // إشعار للعميل
    await prisma.notification.createMany({
      data: await prisma.user.findMany({
        where: {
          company_id: row.companyTask.company_id,
          role: 'CLIENT'
        },
        select: { id: true }
      }).then(users => users.map(u => ({
        user_id: u.id,
        message: `resubmissionRequestedDesc|${reason || 'Please review the uploaded document.'}`,
        type: 'RESUBMISSION_REQUESTED',
        related_company_id: row.companyTask.company_id
      })))
    });

    res.json({ success: true, message: 'Resubmission requested' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// MARK ALL NOTIFICATIONS READ
// ─────────────────────────────────────────────────────────────────────────────
router.put('/notifications/read-all', authMiddleware, async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { user_id: req.user.id },
      data: { is_read: 1 }
    });

    res.json({ success: true });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICATIONS LIST
// ─────────────────────────────────────────────────────────────────────────────
router.get('/notifications', authMiddleware, async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { user_id: req.user.id },
      orderBy: { created_at: 'desc' },
      take: 50,
      include: {
        related_company: {
          select: { name: true }
        }
      }
    });

    const formattedNotifications = notifications.map(n => ({
      ...n,
      company_name: n.related_company?.name
    }));

    console.log('NOTIFICATIONS:', formattedNotifications);

    res.json({ success: true, notifications: formattedNotifications });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// MARK SINGLE NOTIFICATION READ
// ─────────────────────────────────────────────────────────────────────────────
router.put('/notifications/:id/read', authMiddleware, async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: {
        id: parseInt(req.params.id),
        user_id: req.user.id
      },
      data: { is_read: 1 }
    });

    res.json({ success: true });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// MANUAL OVERRIDE TASK STATUS (ADMIN ONLY)
// ─────────────────────────────────────────────────────────────────────────────
router.put('/tasks/:id/status', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin only' });
    }

    const { status } = req.body;
    const taskId = parseInt(req.params.id);

    await prisma.companyTask.update({
      where: { id: taskId },
      data: { status }
    });

    const taskRow = await prisma.companyTask.findUnique({
      where: { id: taskId },
      select: { company_stage_id: true }
    });

    if (!taskRow) {
      return res.json({ success: true, message: 'Task status updated' });
    }

    const remainingTasks = await prisma.companyTask.count({
      where: {
        company_stage_id: taskRow.company_stage_id,
        status: { not: 'COMPLETED' }
      }
    });

    const stageCompleted = remainingTasks === 0;

    await prisma.companyStage.update({
      where: { id: taskRow.company_stage_id },
      data: { status: stageCompleted ? 'COMPLETED' : 'IN_PROGRESS' }
    });

    const currentStage = await prisma.companyStage.findUnique({
      where: { id: taskRow.company_stage_id },
      select: { company_id: true, stage_id: true }
    });

    if (!currentStage) {
      return res.json({ success: true, message: 'Task status updated' });
    }

    if (!stageCompleted) {
      const nextStage = await prisma.companyStage.findFirst({
        where: {
          company_id: currentStage.company_id,
          stage: {
            stage_order: {
              gt: await prisma.stage.findUnique({
                where: { id: currentStage.stage_id },
                select: { stage_order: true }
              }).then(s => s?.stage_order || 0)
            }
          }
        },
        include: { stage: true }
      });

      if (nextStage) {
        await prisma.companyStage.updateMany({
          where: {
            company_id: currentStage.company_id,
            stage: {
              stage_order: { gt: currentStage.stage_id }
            }
          },
          data: { status: 'LOCKED' }
        });
      }

      return res.json({ success: true, message: 'Task status updated' });
    }

    const nextStage = await prisma.companyStage.findFirst({
      where: {
        company_id: currentStage.company_id,
        stage: {
          stage_order: {
            gt: await prisma.stage.findUnique({
              where: { id: currentStage.stage_id },
              select: { stage_order: true }
            }).then(s => s?.stage_order || 0)
          }
        }
      },
      orderBy: { stage: { stage_order: 'asc' } }
    });

    if (nextStage) {
      await prisma.companyStage.update({
        where: { id: nextStage.id },
        data: { status: 'IN_PROGRESS' }
      });
    }

    updateCompanyStatus(currentStage.company_id);

    res.json({ success: true, message: 'Task status updated' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// MANUAL OVERRIDE COMPANY STATUS (ADMIN ONLY)
// ─────────────────────────────────────────────────────────────────────────────
router.put('/companies/:id/status', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin only' });
    }

    const { status } = req.body;
    const companyId = parseInt(req.params.id);

    await prisma.company.update({
      where: { id: companyId },
      data: { status }
    });

    res.json({ success: true, message: 'Company status updated' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// MANUAL OVERRIDE STAGE STATUS (ADMIN ONLY)
// ─────────────────────────────────────────────────────────────────────────────
router.put('/stages/:id/status', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin only' });
    }

    const { status } = req.body;
    const stageId = parseInt(req.params.id);

    await prisma.companyStage.update({
      where: { id: stageId },
      data: { status }
    });

    res.json({ success: true, message: 'Stage status updated' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'DB error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// FINAL LICENSE UPLOAD
// ─────────────────────────────────────────────────────────────────────────────
router.post('/tasks/:taskId/final-license', authMiddleware, employeeOrAdmin, upload.single('file'), async (req, res) => {
  try {
    const taskId = parseInt(req.params.taskId);

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'File is required' });
    }

    const fileUrl = `http://localhost:3000/uploads/${req.file.filename}`;

    await prisma.taskDocument.create({
      data: {
        company_task_id: taskId,
        file_name: req.file.originalname,
        file_url: fileUrl,
        uploaded_by: req.user.id,
        status: 'APPROVED'
      }
    });

    const task = await prisma.companyTask.findUnique({
      where: { id: taskId },
      select: { company_id: true }
    });

    if (task) {
      await prisma.notification.createMany({
        data: await prisma.user.findMany({
          where: {
            company_id: task.company_id,
            role: 'CLIENT'
          },
          select: { id: true }
        }).then(users => users.map(u => ({
          user_id: u.id,
          message: 'licenseIssuedDesc',
          type: 'LICENSE_ISSUED',
          related_company_id: task.company_id
        })))
      });
    }

    await prisma.companyTask.update({
      where: { id: taskId },
      data: { status: 'COMPLETED' }
    });

    const taskRow = await prisma.companyTask.findUnique({
      where: { id: taskId },
      select: { company_stage_id: true }
    });

    if (!taskRow) {
      return res.json({ success: true });
    }

    const remainingTasks = await prisma.companyTask.count({
      where: {
        company_stage_id: taskRow.company_stage_id,
        status: { not: 'COMPLETED' }
      }
    });

    if (remainingTasks === 0) {
      await prisma.companyStage.update({
        where: { id: taskRow.company_stage_id },
        data: { status: 'COMPLETED' }
      });

      const currentStage = await prisma.companyStage.findUnique({
        where: { id: taskRow.company_stage_id },
        select: { company_id: true }
      });

      if (!currentStage) {
        return res.json({ success: true });
      }

      const nextStage = await prisma.companyStage.findFirst({
        where: {
          company_id: currentStage.company_id,
          stage: {
            stage_order: {
              gt: await prisma.companyStage.findUnique({
                where: { id: taskRow.company_stage_id },
                include: { stage: { select: { stage_order: true } } }
              }).then(cs => cs?.stage?.stage_order || 0)
            }
          }
        },
        orderBy: { stage: { stage_order: 'asc' } }
      });

      if (nextStage) {
        await prisma.companyStage.update({
          where: { id: nextStage.id },
          data: { status: 'IN_PROGRESS' }
        });
      }

      updateCompanyStatus(currentStage.company_id);
    }

    res.json({ success: true });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false });
  }
});

module.exports = router;