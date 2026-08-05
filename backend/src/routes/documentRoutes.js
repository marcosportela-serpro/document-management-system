const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const multer = require('multer');
const DocumentMetadataRepository = require('../repositories/documentMetadataRepository');
const FileStorageRepository = require('../repositories/fileStorageRepository');
const DocumentService = require('../services/documentService');
const { AppError } = require('../services/errors');
const { DocumentController, errorHandler } = require('../controllers/documentController');

function createDocumentRoutes() {
  const router = express.Router();

  const metadataRepository = new DocumentMetadataRepository();
  const fileStorageRepository = new FileStorageRepository();
  const documentService = new DocumentService({ metadataRepository, fileStorageRepository });
  const documentController = new DocumentController({ documentService });

  const maxFileSize = Number(process.env.MAX_FILE_SIZE_BYTES || 10 * 1024 * 1024);
  const allowedMimeTypes = (process.env.ALLOWED_MIME_TYPES || 'application/pdf,image/png,image/jpeg')
    .split(',')
    .map((type) => type.trim())
    .filter(Boolean);

  const storageDir = process.env.STORAGE_DIR
    ? path.resolve(process.cwd(), process.env.STORAGE_DIR)
    : path.resolve(__dirname, '../../storage');

  fs.mkdirSync(storageDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, storageDir),
    filename: (req, file, cb) => {
      const extension = path.extname(file.originalname);
      const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2)}${extension}`;
      cb(null, uniqueName);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: maxFileSize },
    fileFilter: (req, file, cb) => {
      if (!allowedMimeTypes.includes(file.mimetype)) {
        return cb(new AppError('Tipo de arquivo não suportado.', 415, 'unsupported_media_type'));
      }

      return cb(null, true);
    },
  });

  const requireUserId = (req, res, next) => {
    if (!req.header('X-User-Id')) {
      return res.status(400).json({
        error: 'missing_user_id',
        message: 'Cabeçalho X-User-Id é obrigatório.',
      });
    }

    return next();
  };

  router.post('/upload', requireUserId, upload.single('file'), documentController.uploadDocument);
  router.get('/documents', requireUserId, documentController.listDocuments);
  router.get('/documents/:id/download', requireUserId, documentController.downloadDocument);

  router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error: 'file_too_large',
          message: 'Arquivo excede o tamanho máximo permitido.',
        });
      }

      return res.status(400).json({
        error: 'multer_error',
        message: err.message,
      });
    }

    return next(err);
  });

  router.use(errorHandler);

  return router;
}

module.exports = createDocumentRoutes;