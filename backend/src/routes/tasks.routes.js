const express = require('express');
const router = express.Router();
const prisma = require('../../prisma/prisma');

// GET ALL TASKS
router.get('/', async (req, res) => {
  try {
    const { stage_id, sector_id } = req.query;

    const tasks = await prisma.task.findMany({
      where: {
        ...(stage_id && { stage_id: parseInt(stage_id) }),
        ...(sector_id && { sector_id: parseInt(sector_id) })
      },
      orderBy: [
        { stage_id: 'asc' },
        { task_order: 'asc' }
      ],
      include: {
        stage: {
          select: {
            name: true,
            name_ar: true
          }
        },
        sector: {
          select: {
            name_en: true,
            name_ar: true
          }
        }
      }
    });

    const formattedTasks = tasks.map(t => ({
      id: t.id,
      stage_id: t.stage_id,
      sector_id: t.sector_id,
      title: t.title,
      title_ar: t.title_ar,
      description: t.description,
      description_ar: t.description_ar,
      required: t.required,
      task_order: t.task_order,
      is_active: t.is_active,
      task_type: t.task_type,
      is_global: t.is_global,
      stage_name: t.stage?.name,
      stage_name_ar: t.stage?.name_ar,
      sector_name: t.sector?.name_en,
      sector_name_ar: t.sector?.name_ar
    }));

    res.json({
      success: true,
      tasks: formattedTasks
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tasks'
    });
  }
});

// CREATE TASK
router.post('/', async (req, res) => {
  try {
    const {
      stage_id,
      sector_id,
      title,
      title_ar,
      description,
      description_ar,
      required,
      task_type,
      is_global
    } = req.body;

    const lastTask = await prisma.task.findFirst({
      where: {
        stage_id: parseInt(stage_id),
        sector_id: parseInt(sector_id)
      },
      orderBy: {
        task_order: 'desc'
      }
    });

    const nextOrder = (lastTask?.task_order || 0) + 1;

    const newTask = await prisma.task.create({
      data: {
        title,
        title_ar: title_ar || null,
        description: description || null,
        description_ar: description_ar || null,
        required: required ? 1 : 0,
        task_order: nextOrder,
        is_active: 1,
        task_type: task_type || null,
        is_global: is_global || 0,
        stage: {
          connect: { id: parseInt(stage_id) }
        },
        sector: {
          connect: { id: parseInt(sector_id) }
        }
      }
    });

    const companies = await prisma.company.findMany({
      where: Number(sector_id) === 5
        ? {}
        : { sector_id: parseInt(sector_id) }
    });

    for (const company of companies) {
      const companyStage = await prisma.companyStage.findFirst({
        where: {
          company_id: company.id,
          stage_id: parseInt(stage_id)
        }
      });

      if (!companyStage) continue;

      const existingTask = await prisma.companyTask.findFirst({
        where: {
          company_id: company.id,
          task_id: newTask.id
        }
      });

      if (existingTask) continue;

      await prisma.companyTask.create({
        data: {
          company_id: company.id,
          task_id: newTask.id,
          company_stage_id: companyStage.id,
          status: 'PENDING'
        }
      });
    }

    const docs = req.body.documents || [];

    if (docs.length > 0) {
      await prisma.taskRequiredDocument.createMany({
        data: docs.map(doc => ({
          task_id: newTask.id,
          document_name: doc,
          is_required: 1
        }))
      });
    }

    res.json({
      success: true,
      id: newTask.id
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error creating task'
    });
  }
});

// UPDATE TASK
// UPDATE TASK
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const taskId = parseInt(id);

    const {
      stage_id,
      sector_id,
      title,
      title_ar,
      description,
      description_ar,
      required,
      task_type,
      is_global
    } = req.body;

    console.log('UPDATE REQUEST', { stage_id, sector_id, title });

    // بناء data object ديناميكياً
    const updateData = {
      title,
      title_ar: title_ar || null,
      description: description || null,
      description_ar: description_ar || null,
      required: required !== undefined ? (required ? 1 : 0) : undefined,
      task_type: task_type !== undefined ? task_type : undefined,
      is_global: is_global !== undefined ? is_global : undefined,
    };

    // إضافة stage فقط لو موجود stage_id
    if (stage_id !== undefined) {
      updateData.stage = {
        connect: { id: parseInt(stage_id) }
      };
    }

    // إضافة sector فقط لو موجود sector_id
    if (sector_id !== undefined) {
      updateData.sector = {
        connect: { id: parseInt(sector_id) }
      };
    }

    // إزالة undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    await prisma.task.update({
      where: { id: taskId },
      data: updateData
    });

    console.log('TASK UPDATED', id, stage_id, sector_id);

    // باقي الكود نفسه...
    // Delete old company tasks
    await prisma.companyTask.deleteMany({
      where: { task_id: taskId }
    });

    console.log('OLD COMPANY TASKS DELETED');

    // إذا ما في stage_id أو sector_id، نحتاج نجيبهم من Task
    const updatedTask = await prisma.task.findUnique({
      where: { id: taskId },
      select: { stage_id: true, sector_id: true }
    });

    const finalStageId = stage_id !== undefined ? parseInt(stage_id) : updatedTask.stage_id;
    const finalSectorId = sector_id !== undefined ? parseInt(sector_id) : updatedTask.sector_id;

    const companies = await prisma.company.findMany({
      where: Number(finalSectorId) === 5
        ? {}
        : { sector_id: finalSectorId }
    });

    console.log('MATCHING COMPANIES', companies.length);

    for (const company of companies) {
      const companyStage = await prisma.companyStage.findFirst({
        where: {
          company_id: company.id,
          stage_id: finalStageId
        }
      });

      if (!companyStage) continue;

      await prisma.companyTask.create({
        data: {
          company_id: company.id,
          task_id: taskId,
          company_stage_id: companyStage.id,
          status: 'PENDING'
        }
      });
    }

    res.json({
      success: true
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error updating task'
    });
  }
});

// DELETE TASK
router.delete('/:id', async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);

    await prisma.companyTask.deleteMany({
      where: { task_id: taskId }
    });

    await prisma.taskRequiredDocument.deleteMany({
      where: { task_id: taskId }
    });

    await prisma.task.delete({
      where: { id: taskId }
    });

    res.json({
      success: true
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error deleting task'
    });
  }
});

module.exports = router;