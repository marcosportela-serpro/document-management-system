const { AppError } = require('../services/errors');
const path = require('node:path');

class DocumentsController {
  constructor({ documentsService }) {
    this.documentsService = documentsService;
  }

  uploadDocument = async (req, res, next) => {
    try {
      const owner = req.owner;
      const metadata = await this.documentsService.createDocument({
        file: req.file,
        owner,
      });

      res.status(201).json(this.toResponse(metadata));
    } catch (error) {
      next(error);
    }
  };

  listDocuments = async (req, res, next) => {
    try {
      const owner = req.owner;
      const items = this.documentsService
        .listDocuments({ owner })
        .map((document) => this.toResponse(document));

      res.status(200).json({
        items,
        count: items.length,
      });
    } catch (error) {
      next(error);
    }
  };

  downloadDocument = async (req, res, next) => {
    try {
      const owner = req.owner;
      const { id } = req.params;
      const document = await this.documentsService.getDownloadPayload({ id, owner });
      const safeDownloadName = path.basename(document.originalName || 'documento');

      res.download(document.path, safeDownloadName, (error) => {
        if (error) {
          next(error);
        }
      });
    } catch (error) {
      next(error);
    }
  };

  toResponse(metadata) {
    return {
      id: metadata.id,
      originalName: metadata.originalName,
      mimeType: metadata.mimeType,
      size: metadata.size,
      uploadedAt: metadata.uploadedAt,
      owner: metadata.owner,
    };
  }
}

function documentsErrorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  return next(err);
}

module.exports = {
  DocumentsController,
  documentsErrorHandler,
};