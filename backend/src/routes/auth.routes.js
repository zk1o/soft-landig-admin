const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../../prisma/prisma');
const upload = require("../middleware/upload");

const authMiddleware = require('../middleware/authMiddleware');
const checkOwnership = require('../middleware/ownership');
const checkRole = require("../middleware/checkRole");

const { generateWorkflow } = require('../services/workflow.service');
const { sendOTP } = require("../services/email.service");

const PHONE_REGEX = /^\d{10}$/;

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getExpiry() {
  return new Date(Date.now() + 5 * 60 * 1000).toISOString();
}

function getResendTime() {
  return new Date(Date.now() + 35 * 1000).toISOString();
}

// ================= HELPERS =================

function sendSuccess(res, message, data = {}, status = 200) {
  return res.status(status).json({
    success: true,
    message,
    ...data
  });
}

function sendError(res, status, message, data = {}) {
  return res.status(status).json({
    success: false,
    message,
    ...data
  });
}

function isValidPhone(phone) {
  return PHONE_REGEX.test(String(phone || ''));
}

async function findUserByEmail(email) {
  return await prisma.user.findUnique({
    where: { email }
  });
}

// ================= REGISTER WITH COMPANY =================

router.post(
  '/register-with-company',
  upload.fields([
    { name: "logo", maxCount: 1 },
    { name: "companyProfile", maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const {
        name,
        email,
        password,
        company_name,
        manager_name,
        sector_id,
        country,
        phone,
        description,
        founders
      } = req.body;

      if (!email || !password || !company_name) {
        return sendError(res, 400, 'Missing required fields');
      }

      if (phone && !isValidPhone(phone)) {
        return sendError(res, 400, 'Phone must be exactly 10 digits');
      }

      // check existing email
      const existingUser = await findUserByEmail(email);

      if (existingUser) {
        return sendError(res, 400, 'Email already exists');
      }

      const otp = generateOTP();

      // Save registration data with logo filename
      const payload = {
        ...req.body,
        logo_url: req.files?.logo?.[0]?.filename || null,
      };

      await prisma.otpRequest.deleteMany({
        where: {
          email,
          type: 'REGISTER'
        }
      });

      await prisma.otpRequest.create({
        data: {
          email,
          otp,
          type: 'REGISTER',
          payload: JSON.stringify(payload),
          expires_at: new Date(getExpiry()),
          resend_after: new Date(getResendTime())
        }
      });

      try {
        await sendOTP(email, otp);
        return sendSuccess(res, "OTP sent", { requiresOTP: true });
      } catch {
        return sendError(res, 500, "Email failed");
      }

    } catch (err) {
      console.error(err);
      sendError(res, 500, 'Server error');
    }
  }
);

// ================= VERIFY REGISTER OTP =================

router.post('/verify-register-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    const record = await prisma.otpRequest.findFirst({
      where: {
        email,
        type: 'REGISTER'
      }
    });

    if (!record) {
      return sendError(res, 404, 'OTP not found');
    }

    if (record.otp !== otp) {
      return sendError(res, 400, 'Invalid OTP');
    }

    if (new Date() > new Date(record.expires_at)) {
      return sendError(res, 400, 'OTP expired');
    }

    const data = JSON.parse(record.payload);
    const hashedPassword = await bcrypt.hash(data.password, 10);

    // Create company
    const company = await prisma.company.create({
      data: {
        name: data.company_name,
        manager_name: data.manager_name || data.name,
        country: data.country,
        sector_id: parseInt(data.sector_id),
        description: data.description || "",
        phone: data.phone || "",
        email: data.email,
        logo_url: data.logo_url || null,
        status: "PENDING"
      }
    });

    const companyId = company.id;

    // Generate workflow
    try {
      await generateWorkflow(companyId, parseInt(data.sector_id));
      console.log("Workflow generated ✅");
    } catch (err) {
      console.error("Workflow generation failed ❌", err);
    }

    // Send notification to all admins
    try {
      const admins = await prisma.user.findMany({
        where: { role: 'ADMIN' }
      });

      if (admins.length > 0) {
        await prisma.notification.createMany({
          data: admins.map(admin => ({
            user_id: admin.id,
            message: `newCompanyRegisteredDesc|${data.company_name}`,
            type: 'NEW_COMPANY',
            is_read: 0
          }))
        });
      }
    } catch (err) {
      console.error("Failed to notify admins:", err);
    }

    // Create founders
    if (data.founders && Array.isArray(data.founders)) {
      const cleanFounders = data.founders.filter(f => f.trim() !== "");
      if (cleanFounders.length > 0) {
        await prisma.founder.createMany({
          data: cleanFounders.map(founderName => ({
            company_id: companyId,
            full_name: founderName
          }))
        });
      }
    }

    // Create user
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
        role: 'CLIENT',
        company_id: companyId,
        status: 'ACTIVE'
      }
    });

    // Delete OTP record
    await prisma.otpRequest.delete({
      where: { id: record.id }
    });

    const token = jwt.sign(
      {
        id: user.id,
        role: 'CLIENT',
        company_id: companyId
      },
      process.env.JWT_SECRET || 'secret_key',
      { expiresIn: '7d' }
    );

    return sendSuccess(res, 'Account created', {
      token,
      user: {
        id: user.id,
        name: data.name,
        email: data.email,
        role: 'CLIENT',
        company_id: companyId
      }
    });

  } catch (err) {
    console.error(err);
    return sendError(res, 500, 'Server error');
  }
});

// ================= LOGIN =================

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 400, 'Email and password are required');
    }

    const user = await findUserByEmail(email);

    if (!user) {
      return sendError(res, 401, 'Invalid credentials');
    }

    if (user.status && user.status.toUpperCase() === 'INACTIVE') {
      return sendError(res, 403, 'Your account has been deactivated');
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return sendError(res, 401, 'Invalid credentials');
    }

    // Generate OTP
    const otp = generateOTP();

    // Delete old OTP
    await prisma.otpRequest.deleteMany({
      where: {
        email,
        type: 'LOGIN'
      }
    });

    // Save OTP
    await prisma.otpRequest.create({
      data: {
        email,
        otp,
        type: 'LOGIN',
        expires_at: new Date(getExpiry()),
        resend_after: new Date(getResendTime())
      }
    });

    try {
      await sendOTP(email, otp);
      return sendSuccess(res, 'OTP sent', { requiresOTP: true });
    } catch (mailErr) {
      console.log(mailErr);
      return sendError(res, 500, 'Email failed');
    }

  } catch (error) {
    console.error(error);
    return sendError(res, 500, 'Server error');
  }
});

// ================= VERIFY LOGIN OTP =================

router.post('/verify-login-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return sendError(res, 400, "OTP required");
    }

    const otpRow = await prisma.otpRequest.findFirst({
      where: {
        email,
        otp,
        type: 'LOGIN'
      }
    });

    if (!otpRow) {
      return sendError(res, 400, "رمز التحقق غير صحيح");
    }

    if (new Date(otpRow.expires_at) < new Date()) {
      return sendError(res, 400, "انتهت صلاحية الرمز");
    }

    const user = await findUserByEmail(email);

    if (!user) {
      return sendError(res, 404, "User not found");
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
        company_id: user.company_id
      },
      process.env.JWT_SECRET || "secret_key",
      { expiresIn: "7d" }
    );

    // Delete OTP record
    await prisma.otpRequest.deleteMany({
      where: {
        email,
        type: 'LOGIN'
      }
    });

    return sendSuccess(res, "Login successful ✅", {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        company_id: user.company_id
      }
    });

  } catch (error) {
    console.log(error);
    return sendError(res, 500, "Server error");
  }
});

// ================= CURRENT USER =================

router.get('/me', authMiddleware, (req, res) => {
  res.json({
    message: 'Current user',
    user: req.user
  });
});

// ================= OWNERSHIP TEST =================

router.get("/company/:companyId", authMiddleware, checkOwnership, (req, res) => {
  res.json({
    message: "هذا بيانات شركتك فقط ✅"
  });
});

// ================= ADMIN TEST =================

router.get("/admin-only", authMiddleware, checkRole("ADMIN"), (req, res) => {
  res.json({
    message: "Welcome Admin 🔥"
  });
});

// ================= CREATE ADMIN =================

router.post("/create-admin", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await findUserByEmail(email);

    if (existingUser) {
      return sendError(res, 400, "Email already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "ADMIN",
        company_id: null,
        status: "ACTIVE"
      }
    });

    sendSuccess(res, "Admin created successfully 🔥", {
      admin_id: admin.id
    });

  } catch (err) {
    console.error(err);
    sendError(res, 500, "Server error");
  }
});

// ================= CREATE EMPLOYEE =================

router.post("/users/employee", authMiddleware, checkRole(["ADMIN", "CLIENT"]), async (req, res) => {
  try {
    const { name, email, password, company_id } = req.body;

    const companyId = req.user.role === "ADMIN"
      ? company_id
      : req.user.company_id;

    if (!companyId) {
      return sendError(res, 400, "Company is required");
    }

    const existingUser = await findUserByEmail(email);

    if (existingUser) {
      return sendError(res, 400, "Email already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const employee = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "EMPLOYEE",
        company_id: parseInt(companyId)
      }
    });

    sendSuccess(res, "Employee created ✅", {
      employee_id: employee.id
    });

  } catch (err) {
    console.error(err);
    sendError(res, 500, "Server error");
  }
});

// ================= GET EMPLOYEES =================

router.get("/users/employees", authMiddleware, checkRole(["ADMIN", "CLIENT"]), async (req, res) => {
  try {
    const companyId = req.user.role === "ADMIN"
      ? req.query.company_id
      : req.user.company_id;

    if (!companyId) {
      return sendError(res, 400, "Company ID is required");
    }

    const employees = await prisma.user.findMany({
      where: {
        company_id: parseInt(companyId),
        role: 'EMPLOYEE'
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    });

    sendSuccess(res, "Employees fetched successfully", { employees });

  } catch (err) {
    console.error("Employees fetch error:", err);
    sendError(res, 500, "Error fetching employees");
  }
});

// ===== PUT USER =====

router.put("/users/:id", authMiddleware, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { name, email, password, company_id, status } = req.body;

    let finalPassword = undefined;

    if (password && password.trim() !== "") {
      finalPassword = await bcrypt.hash(password, 10);
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        name,
        email,
        ...(finalPassword && { password: finalPassword }),
        company_id: company_id ? parseInt(company_id) : null,
        status
      }
    });

    // If user is CLIENT, update company email too
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, company_id: true }
    });

    if (user && user.role === "CLIENT" && user.company_id) {
      await prisma.company.update({
        where: { id: user.company_id },
        data: { email }
      });
    }

    res.json({
      success: true,
      message: "User updated successfully"
    });

  } catch (error) {
    console.error(error);

    // Handle unique constraint error
    if (error.code === 'P2002') {
      return res.status(400).json({
        success: false,
        message: "Email already exists"
      });
    }

    res.status(500).json({
      success: false,
      message: "Error updating user"
    });
  }
});

// ====== DELETE USER =======

router.delete("/users/:id", authMiddleware, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, company_id: true }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // If CLIENT, delete all company data first
    if (user.role === "CLIENT" && user.company_id) {
      const companyId = user.company_id;

      // Delete task documents
      await prisma.taskDocument.deleteMany({
        where: {
          companyTask: {
            company_id: companyId
          }
        }
      });

      // Delete company tasks
      await prisma.companyTask.deleteMany({
        where: { company_id: companyId }
      });

      // Delete company stages
      await prisma.companyStage.deleteMany({
        where: { company_id: companyId }
      });

      // Delete founders
      await prisma.founder.deleteMany({
        where: { company_id: companyId }
      });

      // Delete company
      await prisma.company.delete({
        where: { id: companyId }
      });
    }

    // Delete user
    await prisma.user.delete({
      where: { id: userId }
    });

    res.json({
      success: true,
      message: "User deleted successfully"
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error deleting user"
    });
  }
});

// ===== UPDATE USER STATUS =====

router.put("/users/:id/status", authMiddleware, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { status } = req.body;

    await prisma.user.update({
      where: { id: userId },
      data: { status }
    });

    // Get user info
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { company_id: true, role: true }
    });

    // If CLIENT, update company status too
    if (user && user.role === "CLIENT" && user.company_id) {
      await prisma.company.update({
        where: { id: user.company_id },
        data: {
          status: status === "ACTIVE" ? "UNDER_REVIEW" : "DISABLED"
        }
      });
    }

    res.json({
      success: true,
      message: "Status updated successfully"
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error updating status"
    });
  }
});

// ================= GET ALL USERS (ADMIN) =================

router.get("/users", authMiddleware, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { id: 'desc' },
      include: {
        company: {
          select: { name: true }
        }
      }
    });

    const formattedUsers = users.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      company_id: u.company_id,
      company: u.company?.name
    }));

    res.json({
      success: true,
      users: formattedUsers
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching users"
    });
  }
});

// ================ GET ALL COMPANIES ==================

router.get("/companies", authMiddleware, async (req, res) => {
  try {
    console.log("AUTH COMPANIES ROUTE");

    const companies = await prisma.company.findMany({
      orderBy: { id: 'desc' },
      include: {
        sector: {
          select: { name_en: true, name_ar: true }
        },
        companyStages: {
          select: {
            status: true,
            stage: {
              select: { name: true, stage_order: true }
            }
          }
        }
      }
    });

    const allFounders = await prisma.founder.findMany();

    const formattedCompanies = companies.map(c => {
      const completedStages = c.companyStages.filter(cs => cs.status === 'COMPLETED').length;
      const totalStages = c.companyStages.length;
      const currentStage = c.companyStages.find(cs => cs.status === 'IN_PROGRESS');

      return {
        ...c,
        name_en: c.sector?.name_en,
        name_ar: c.sector?.name_ar,
        completed_stages: completedStages,
        total_stages: totalStages,
        current_stage: currentStage?.stage?.name || null,
        founders: allFounders
          .filter(f => f.company_id === c.id)
          .map(f => f.full_name)
      };
    });

    console.log(formattedCompanies[0]);

    res.json({
      success: true,
      companies: formattedCompanies
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching companies"
    });
  }
});

// ==== EDIT PASSWORD ADMIN ====

router.put("/change-password", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect"
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword }
    });

    res.json({
      success: true,
      message: "Password updated successfully"
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// ================= LOGOUT =================

router.post("/logout", (req, res) => {
  res.json({
    message: "Logged out successfully 👋"
  });
});

// ================= FORGOT PASSWORD =================

router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    const user = await findUserByEmail(email);

    if (!user) {
      return sendError(res, 404, "Email not found");
    }

    const otp = generateOTP();

    await prisma.otpRequest.deleteMany({
      where: {
        email,
        type: 'RESET_PASSWORD'
      }
    });

    await prisma.otpRequest.create({
      data: {
        email,
        otp,
        type: 'RESET_PASSWORD',
        expires_at: new Date(getExpiry()),
        resend_after: new Date(getResendTime())
      }
    });

    await sendOTP(email, otp);

    return sendSuccess(res, "OTP sent", { requiresOTP: true });

  } catch (err) {
    console.error(err);
    sendError(res, 500, "Server error");
  }
});

// ================= RESET PASSWORD =================

router.post("/reset-password", async (req, res) => {
  try {
    const { email, otp, password } = req.body;

    const record = await prisma.otpRequest.findFirst({
      where: {
        email,
        type: 'RESET_PASSWORD'
      }
    });

    if (!record) {
      return sendError(res, 404, "OTP not found");
    }

    if (record.otp !== otp) {
      return sendError(res, 400, "Invalid OTP");
    }

    const hashed = await bcrypt.hash(password, 10);

    await prisma.user.update({
      where: { email },
      data: { password: hashed }
    });

    await prisma.otpRequest.delete({
      where: { id: record.id }
    });

    return sendSuccess(res, "Password updated");

  } catch (err) {
    console.error(err);
    sendError(res, 500, "Server error");
  }
});

console.log("END OF AUTH FILE");
module.exports = router;