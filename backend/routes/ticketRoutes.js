const express = require('express');
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  assignTicket,
  updateTicketStatus,
  addTicketNote,
} = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { ticketUpload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', ticketUpload.single('attachment'), createTicket);
router.get('/', getTickets);
router.get('/:id', getTicketById);
router.put('/:id', updateTicket);
router.delete('/:id', deleteTicket);
router.put('/:id/assign', authorize('admin', 'staff'), assignTicket);
router.put('/:id/status', authorize('admin', 'staff'), updateTicketStatus);
router.post('/:id/notes', addTicketNote);

module.exports = router;
