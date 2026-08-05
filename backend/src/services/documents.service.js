const crypto = require('node:crypto');
const { AppError } = require('./errors');

class DocumentsService {
  constructor({ documentsRepository }) {
    this.documentsRepository = documentsRepository;
  }

  createDocument({ file, owner }) {
    if (!owner) {
      throw new AppError('Cabecalho X-User-Id e obrigatorio.', 400, 'missing_user_id');
    }

    if (!file) {
      throw new AppError('Arquivo e obrigatorio para upload.', 400, 'missing_file');
    }

    const metadata = {
      id: crypto.randomUUID(),
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      owner,
      path: file.path,
    };

    return this.documentsRepository.save(metadata);
  }

  listDocuments({ owner }) {
    if (!owner) {
      throw new AppError('Cabecalho X-User-Id e obrigatorio.', 400, 'missing_user_id');
    }

    return this.documentsRepository.listByOwner(owner);
  }

  async getDownloadPayload({ id, owner }) {
    if (!owner) {
      throw new AppError('Cabecalho X-User-Id e obrigatorio.', 400, 'missing_user_id');
    }

    if (!id) {
      throw new AppError('Identificador do documento e obrigatorio.', 400, 'missing_document_id');
    }

    const document = this.documentsRepository.findById(id);
    if (!document) {
      throw new AppError('Documento nao encontrado.', 404, 'document_not_found');
    }

    if (document.owner !== owner) {
      throw new AppError('Acesso negado ao documento informado.', 403, 'document_forbidden');
    }

    const fileExists = await this.documentsRepository.fileExists(document.path);
    if (!fileExists) {
      throw new AppError('Arquivo fisico nao encontrado.', 404, 'file_not_found');
    }

    return document;
  }
}

module.exports = DocumentsService;