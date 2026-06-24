const prisma = require('../../prisma/prisma');

const updateCompanyStatus = async (companyId) => {
  try {
    const stages = await prisma.companyStage.findMany({
      where: { company_id: companyId },
      include: {
        stage: {
          select: {
            workflow_status: true
          }
        }
      }
    });

    if (!stages.length) {
      return;
    }

    // جميع المراحل مكتملة
    const allCompleted = stages.every(
      (stage) => stage.status === "COMPLETED"
    );

    if (allCompleted) {
      await prisma.company.update({
        where: { id: companyId },
        data: { status: 'APPROVED' }
      });

      return;
    }

    // المرحلة النشطة الحالية
    const activeStage = stages.find(
      (stage) => stage.status === "IN_PROGRESS"
    );

    if (activeStage) {
      let companyStatus = "IN_PROGRESS";

      const workflowPhase = activeStage.stage?.workflow_status;

      if (workflowPhase === "REGISTRATION") {
        companyStatus = "PENDING";
      } else if (workflowPhase === "UNDER_REVIEW") {
        companyStatus = "UNDER_REVIEW";
      } else if (workflowPhase === "PROCESSING") {
        companyStatus = "IN_PROGRESS";
      } else if (workflowPhase === "FINAL_APPROVAL") {
        companyStatus = "APPROVED";
      }

      await prisma.company.update({
        where: { id: companyId },
        data: { status: companyStatus }
      });
    }

  } catch (error) {
    console.error('Update company status error:', error);
    throw error;
  }
};

module.exports = {
  updateCompanyStatus,
};