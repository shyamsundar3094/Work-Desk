const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { getLeads, getLeadById, createLead, updateLead, deleteLead, addFollowupLog } = require('../controllers/lead.controller');

router.use(protect);
router.get('/', getLeads);
router.get('/:id', getLeadById);
router.post('/', createLead);
router.put('/:id', updateLead);
router.delete('/:id', adminOnly, deleteLead);
router.post('/:id/followup', addFollowupLog);

module.exports = router;
