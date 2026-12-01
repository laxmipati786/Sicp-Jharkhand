const multer = require('multer');
const path = require('path');
const fs = require('fs');

const dir = path.join(__dirname, '../../uploads');
fs.mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
  destination: dir,
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^\w.\-]/g, '_')}`),
});

const fileFilter = (req, file, cb) =>
  /^(image|video)\/|application\/pdf/.test(file.mimetype)
    ? cb(null, true)
    : cb(new Error('Only images, videos and PDFs are allowed.'));

module.exports = multer({ storage, fileFilter, limits: { fileSize: 15 * 1024 * 1024, files: 5 } });
