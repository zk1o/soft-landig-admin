const express = require('express');
const router = express.Router();

const prisma = require('../../prisma/prisma');

router.get('/', async (req, res) => {

  try {

    const sectors = await prisma.sector.findMany({
      orderBy: {
        id: 'asc'
      }
    });

    res.json({
      success: true,
      sectors
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch sectors'
    });

  }

});

module.exports = router;