const { AppError } = require('../services/errors');

class DocumentController {
  constructor({ documentService }) {
    this.documentService = documentService;
  }

  uploadDocument = async (req, res, next) => {
    try {
      const owner = req.header('X-User-Id');
      const metadata = this.documentService.createDocument({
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
      const owner = req.header('X-User-Id');
      const items = this.documentService.listDocuments({ owner }).map((item) => this.toResponse(item));

      res.json({
        items,
        count: items.length,
      });
    } catch (error) {
      next(error);
    }
  };

  downloadDocument = async (req, res, next) => {
    try {
      const owner = req.header('X-User-Id');
      const { id } = req.params;
      const document = await this.documentService.getDocumentDownload({ id, owner });

      res.download(document.path, document.originalName, (error) => {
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

function errorHandler(err, req, res, next) {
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
  DocumentController,
  errorHandler,
};