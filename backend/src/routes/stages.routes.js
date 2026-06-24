const express = require('express');
const router = express.Router();
const prisma = require('../../prisma/prisma');

router.get('/', async (req, res) => {
  try {

    const stages = await prisma.stage.findMany({
      where: {
        is_active: 1
      },
      orderBy: {
        stage_order: 'asc'
      },
      select: {
        id: true,
        name: true,
        name_ar: true,
        description: true,
        description_ar: true,
        stage_order: true,
        workflow_status: true,
        weight: true,
        is_active: true
      }
    });

    res.json({
      success: true,
      stages
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      success: false,
      message: 'Error fetching stages'
    });

  }
});

router.post('/', async (req, res) => {

  try {

    const {
      name,
      name_ar,
      description,
      description_ar,
      workflow_phase
    } = req.body;

    const existingStage =
      await prisma.stage.findFirst({
        where: {
          name: {
            equals: name,
            mode: 'insensitive'
          }
        }
      });

    if (existingStage) {
      return res.status(400).json({
        success: false,
        message: 'Stage name already exists'
      });
    }

    const lastStage =
      await prisma.stage.findFirst({
        orderBy: {
          stage_order: 'desc'
        }
      });

    const nextOrder =
      (lastStage?.stage_order || 0) + 1;

    const newStage =
      await prisma.stage.create({
        data: {
          name,
          name_ar: name_ar || null,
          description,
          description_ar: description_ar || null,
          stage_order: nextOrder,
          weight: 25,
          is_active: 1,
          workflow_status:
            workflow_phase || 'PROCESSING'
        }
      });

    const companies =
      await prisma.company.findMany({
        select: {
          id: true
        }
      });

    if (companies.length > 0) {

      await prisma.companyStage.createMany({
        data: companies.map(company => ({
          company_id: company.id,
          stage_id: newStage.id,
          status: 'LOCKED'
        }))
      });

    }

    res.json({
      success: true,
      id: newStage.id
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      success: false,
      message: 'Error creating stage'
    });

  }

});

router.put('/reorder', async (req, res) => {
  const { stages } = req.body;
  console.log('REORDER:', stages);

  if (!stages || !Array.isArray(stages)) {
    return res.status(400).json({
      success: false
    });
  }

  try {
    await prisma.$transaction(
      stages.map((stage, index) =>
        prisma.stage.update({
          where: { id: stage.id },
          data: { stage_order: index + 1 }
        })
      )
    );

    res.json({
      success: true
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error reordering stages'
    });
  }
});

router.put('/:id', async (req, res) => {

  const { id } = req.params;

  const {
    name,
    name_ar,
    description,
    description_ar,
    workflow_phase
  } = req.body;

  try {
    const existingStage = await prisma.stage.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive'
        },
        id: {
          not: parseInt(id)
        }
      }
    });

    if (existingStage) {
      return res.status(400).json({
        success: false,
        message: 'Stage name already exists'
      });
    }

    // السماح بتكرار PROCESSING فقط
    if (
      workflow_phase &&
      workflow_phase !== "PROCESSING"
    ) {

      const existingPhase = await prisma.stage.findFirst({
        where: {
          workflow_status: workflow_phase,
          id: {
            not: parseInt(id)
          }
        }
      });

      if (existingPhase) {
        return res.status(400).json({
          success: false,
          message: "Workflow phase already exists"
        });
      }

    }

    await prisma.stage.update({
      where: { id: parseInt(id) },
      data: {
        name,
        name_ar: name_ar || null,
        description,
        description_ar: description_ar || null,
        workflow_status: workflow_phase
      }
    });

    res.json({
      success: true
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error updating stage'
    });
  }

});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const stageId = parseInt(id);

    const taskCount = await prisma.task.count({
      where: { stage_id: stageId }
    });

    if (taskCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'This stage contains tasks and cannot be deleted'
      });
    }

    // PostgreSQL يحذف تلقائياً CompanyStages المرتبطة
    await prisma.stage.delete({
      where: { id: stageId }
    });

    // إعادة ترتيب المراحل
    const stages = await prisma.stage.findMany({
      orderBy: { stage_order: 'asc' }
    });

    await prisma.$transaction(
      stages.map((stage, index) =>
        prisma.stage.update({
          where: { id: stage.id },
          data: { stage_order: index + 1 }
        })
      )
    );

    res.json({
      success: true
    });

  } catch (error) {
    console.error('DELETE ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting stage'
    });
  }
});

module.exports = router;