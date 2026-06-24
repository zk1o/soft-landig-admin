const prisma = require('../../prisma/prisma');
const { generateWorkflow } = require('../services/workflow.service');

// CREATE COMPANY
exports.createCompany = async (req, res) => {
  try {
    const {
      name,
      manager_name,
      country,
      sector_id,
      founders,
      description,
      phone,
      email
    } = req.body;

    const cleanFounders = founders?.filter(founder => founder.trim() !== "") || [];

    // validation
    if (!name || !manager_name || !country || !sector_id) {
      return res.status(400).json({
        message: "Missing required fields"
      });
    }

    // check sector exists
    const sector = await prisma.sector.findUnique({
      where: { id: parseInt(sector_id) }
    });

    if (!sector) {
      return res.status(400).json({
        message: "Sector not found"
      });
    }

    // create company
    const company = await prisma.company.create({
      data: {
        name,
        manager_name,
        country,
        sector_id: parseInt(sector_id),
        description: description || null,
        phone: phone || null,
        email: email || null,
        status: "PENDING"
      }
    });

    const companyId = company.id;

    // generate workflow (fire-and-forget)
    generateWorkflow(companyId, parseInt(sector_id))
      .then(() => {
        console.log('Workflow generated ✅');
      })
      .catch((err) => {
        console.error('Workflow generation failed ❌', err);
      });

    // link company to current user
    if (req.user) {
      await prisma.user.update({
        where: { id: req.user.id },
        data: { company_id: companyId }
      });
    }

    // founders
    if (cleanFounders.length > 0) {
      await prisma.founder.createMany({
        data: cleanFounders.map(founder => ({
          company_id: companyId,
          full_name: founder
        }))
      });
    }

    res.status(201).json({
      message: "Company created successfully ✅",
      company_id: companyId
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: err.message
    });
  }
};

// GET COMPANY BY ID
exports.getCompanyById = async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    const company = await prisma.company.findUnique({
      where: { id: companyId }
    });

    if (!company) {
      return res.status(404).json({
        message: "Company not found"
      });
    }

    const founders = await prisma.founder.findMany({
      where: { company_id: companyId },
      select: { full_name: true }
    });

    company.founders = founders;

    res.status(200).json(company);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Database error"
    });
  }
};

// UPDATE COMPANY
exports.updateCompany = async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    const {
      name,
      manager_name,
      country,
      sector_id,
      founders,
      description,
      phone,
      email,
      branches_count,
      logo_url
    } = req.body;

    // ownership validation
    if (req.user.role !== "ADMIN" && req.user.company_id != companyId) {
      return res.status(403).json({
        message: "Unauthorized"
      });
    }

    // validation
    if (!name || !manager_name || !country || !sector_id) {
      return res.status(400).json({
        message: "Missing required fields"
      });
    }

    const cleanFounders = founders?.filter(founder => founder.trim() !== "") || [];

    // check sector exists
    const sector = await prisma.sector.findUnique({
      where: { id: parseInt(sector_id) }
    });

    if (!sector) {
      return res.status(400).json({
        message: "Sector not found"
      });
    }

    const currentCompany = await prisma.company.findUnique({
      where: { id: companyId },
      select: { sector_id: true, status: true }
    });

    const sectorChanged = Number(currentCompany.sector_id) !== Number(sector_id);
    const newStatus = sectorChanged ? "UNDER_REVIEW" : currentCompany.status;

    await prisma.company.update({
      where: { id: companyId },
      data: {
        name,
        manager_name,
        country,
        sector_id: parseInt(sector_id),
        status: newStatus,
        description: description || null,
        phone: phone || null,
        email: email || null,
        branches_count: branches_count ? parseInt(branches_count) : null,
        logo_url: logo_url || null
      }
    });

    // مزامنة إيميل العميل مع إيميل الشركة
    await prisma.user.updateMany({
      where: {
        company_id: companyId,
        role: 'CLIENT'
      },
      data: { email }
    });

    // if sector changed, regenerate workflow
    if (sectorChanged) {
      await prisma.companyTask.deleteMany({
        where: { company_id: companyId }
      });

      await prisma.companyStage.deleteMany({
        where: { company_id: companyId }
      });

      await generateWorkflow(companyId, parseInt(sector_id));
    }

    // delete old founders
    await prisma.founder.deleteMany({
      where: { company_id: companyId }
    });

    // insert new founders
    if (cleanFounders.length > 0) {
      await prisma.founder.createMany({
        data: cleanFounders.map(founder => ({
          company_id: companyId,
          full_name: founder
        }))
      });
    }

    res.status(200).json({
      message: "Company updated successfully ✅"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Update failed"
    });
  }
};

// SUBMIT COMPANY
exports.submitCompany = async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    const company = await prisma.company.findUnique({
      where: { id: companyId }
    });

    if (!company) {
      return res.status(404).json({
        message: "Company not found"
      });
    }

    // validation before submit
    if (
      !company.name ||
      !company.manager_name ||
      !company.country ||
      !company.description ||
      !company.phone ||
      !company.email
    ) {
      return res.status(400).json({
        message: "Complete all company information before submission"
      });
    }

    await prisma.company.update({
      where: { id: companyId },
      data: { status: "PENDING" }
    });

    res.status(200).json({
      message: "Company submitted successfully ✅"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Submit failed"
    });
  }
};

// GET ALL COMPANIES
exports.getAllCompanies = async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    const companies = await prisma.company.findMany({
      select: {
        id: true,
        name: true,
        manager_name: true,
        country: true,
        status: true
      }
    });

    res.status(200).json(companies);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Database error"
    });
  }
};

// APPROVE COMPANY
exports.approveCompany = async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    await prisma.company.update({
      where: { id: companyId },
      data: { status: "APPROVED" }
    });

    res.status(200).json({
      message: "Company approved ✅"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Approve failed"
    });
  }
};

// REJECT COMPANY
exports.rejectCompany = async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    const company = await prisma.company.update({
      where: { id: companyId },
      data: { status: "REJECTED" }
    });

    if (!company) {
      return res.status(404).json({
        message: "Company not found"
      });
    }

    res.status(200).json({
      message: "Company rejected ❌"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Reject failed"
    });
  }
};

// NEEDS COMPLETION
exports.needsCompletionCompany = async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    const company = await prisma.company.update({
      where: { id: companyId },
      data: { status: "NEEDS_COMPLETION" }
    });

    if (!company) {
      return res.status(404).json({
        message: "Company not found"
      });
    }

    res.status(200).json({
      message: "Company marked as NEEDS_COMPLETION ⚠️"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Update failed"
    });
  }
};