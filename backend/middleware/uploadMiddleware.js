const multer = require('multer');
const path = require('path');
const fs = require('fs');

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

const ticketStorage = multer.diskStorage({
  destination(req, file, cb) {
    const dest = path.resolve(__dirname, '..', 'uploads', 'tickets');
    ensureDir(dest);
    cb(null, dest);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  },
});

const knowledgeStorage = multer.diskStorage({
  destination(req, file, cb) {
    const dest = path.resolve(__dirname, '..', 'uploads', 'knowledge');
    ensureDir(dest);
    cb(null, dest);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50);
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  },
});

const ticketUpload = multer({
  storage: ticketStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const allowed = ['.png', '.jpg', '.jpeg', '.pdf', '.txt', '.log'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error('Unsupported ticket attachment format. Allowed: png, jpg, pdf, txt, log'));
    }
    cb(null, true);
  },
});

const knowledgeUpload = multer({
  storage: knowledgeStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.pdf' && ext !== '.txt') {
      return cb(new Error('Only .pdf and .txt files are supported for the knowledge base'));
    }
    cb(null, true);
  },
});

module.exports = {
  ticketUpload,
  knowledgeUpload,
};
