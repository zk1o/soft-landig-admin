const prisma = require('../../prisma/prisma');

const generateWorkflow = async (companyId, sectorId) => {
  console.log('Generate workflow started ✅');
  console.log(companyId, sectorId);

  try {
    // Get all active stages
    const stages = await prisma.stage.findMany({
      where: { is_active: 1 },
      orderBy: { stage_order: 'asc' }
    });

    if (!stages.length) {
      console.log('No stages found ❌');
      throw new Error('No stages found');
    }

    for (let i = 0; i < stages.length; i++) {
      const stage = stages[i];

      // First stage completed, second in progress, rest locked
      let status = 'LOCKED';
      if (i === 0) {
        status = 'COMPLETED';
      }
      if (i === 1) {
        status = 'IN_PROGRESS';
      }

      const companyStage = await prisma.companyStage.create({
        data: {
          company_id: companyId,
          stage_id: stage.id,
          status
        }
      });

      // Fetch tasks for this stage + sector
      const tasks = await prisma.task.findMany({
        where: {
          stage_id: stage.id,
          is_active: 1,
          OR: [
            { sector_id: sectorId },
            { sector_id: 5 }
          ]
        },
        orderBy: { task_order: 'asc' }
      });

      if (!tasks.length) {
        console.log(`No tasks found for stage ${stage.id}`);
        
        // If this is the last stage and no tasks found anywhere
        if (i === stages.length - 1) {
          const allCompanyStages = await prisma.companyStage.findMany({
            where: { company_id: companyId }
          });
          
          const allTasks = await prisma.companyTask.findMany({
            where: { company_id: companyId }
          });

          if (allTasks.length === 0) {
            throw new Error('No tasks found for workflow generation');
          }
        }
        
        continue;
      }

      // Create company tasks
      await prisma.companyTask.createMany({
        data: tasks.map(task => ({
          company_id: companyId,
          task_id: task.id,
          company_stage_id: companyStage.id,
          status: 'PENDING'
        }))
      });
    }

  } catch (error) {
    console.error('Workflow generation error:', error);
    throw error;
  }
};

const updateCompanyStatus = async (companyId) => {
  try {
    const stages = await prisma.companyStage.findMany({
      where: { company_id: companyId }
    });

    // If all stages completed
    const allCompleted = stages.length > 0 && stages.every(stage => stage.status === "COMPLETED");

    let newStatus = "PENDING";

    if (allCompleted) {
      newStatus = "APPROVED";
    } else {
      const completedCount = stages.filter(s => s.status === "COMPLETED").length;

      if (completedCount <= 1) {
        // Registration only completed
        newStatus = "PENDING";
      } else {
        // Started executing remaining stages
        newStatus = "IN_PROGRESS";
      }
    }

    await prisma.company.update({
      where: { id: companyId },
      data: { status: newStatus }
    });

    return newStatus;

  } catch (error) {
    console.error('Update company status error:', error);
    throw error;
  }
};

module.exports = {
  generateWorkflow,
  updateCompanyStatus
};