const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const multer = require('multer');
const DocumentMetadataRepository = require('../repositories/documentMetadataRepository');
const FileStorageRepository = require('../repositories/fileStorageRepository');
const DocumentsService = require('../services/documents.service');
const { AppError } = require('../services/errors');
const { DocumentsController, documentsErrorHandler } = require('../controllers/documents.controller');

function createDocumentsRoutes() {
  const router = express.Router();

  const maxFileSize = Number(process.env.MAX_FILE_SIZE_BYTES || 10 * 1024 * 1024);
  const allowedMimeTypes = (process.env.ALLOWED_MIME_TYPES || 'application/pdf,image/png,image/jpeg')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const resolvedStorageDir = process.env.STORAGE_DIR
    ? path.resolve(process.cwd(), process.env.STORAGE_DIR)
    : path.resolve(__dirname, '../../storage');
  const projectRoot = process.cwd();
  const projectRootPrefix = `${projectRoot}${path.sep}`;

  if (resolvedStorageDir !== projectRoot && !resolvedStorageDir.startsWith(projectRootPrefix)) {
    throw new Error('STORAGE_DIR deve estar dentro do diretorio de trabalho da aplicacao.');
  }

  const storageDir = resolvedStorageDir;

  fs.mkdirSync(storageDir, { recursive: true });

  const metadataRepository = new DocumentMetadataRepository();
  const fileStorageRepository = new FileStorageRepository({ storageDir });
  const documentsService = new DocumentsService({
    metadataRepository,
    fileStorageRepository,
    allowedMimeTypes,
  });
  const documentsController = new DocumentsController({ documentsService });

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
    limits: {
      fileSize: maxFileSize,
    },
    fileFilter: (req, file, cb) => {
      if (!allowedMimeTypes.includes(file.mimetype)) {
        return cb(new AppError('Tipo de arquivo nao suportado.', 415, 'unsupported_media_type'));
      }

      return cb(null, true);
    },
  });

  const requireUserId = (req, res, next) => {
    const owner = req.header('X-User-Id');
    if (!owner || !owner.trim()) {
      return res.status(400).json({
        error: 'missing_user_id',
        message: 'Cabecalho X-User-Id e obrigatorio.',
      });
    }

    req.owner = owner.trim();

    return next();
  };

  router.post('/upload', requireUserId, upload.single('file'), documentsController.uploadDocument);
  router.get('/documents', requireUserId, documentsController.listDocuments);
  router.get('/documents/:id/download', requireUserId, documentsController.downloadDocument);

  router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error: 'file_too_large',
          message: 'Arquivo excede o tamanho maximo permitido.',
        });
      }

      return res.status(400).json({
        error: 'multer_error',
        message: err.message,
      });
    }

    return next(err);
  });

  router.use(documentsErrorHandler);

  return router;
}

module.exports = createDocumentsRoutes;