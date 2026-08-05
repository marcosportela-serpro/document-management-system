const crypto = require('node:crypto');
const { AppError } = require('./errors');

class DocumentService {
  constructor({ metadataRepository, fileStorageRepository }) {
    this.metadataRepository = metadataRepository;
    this.fileStorageRepository = fileStorageRepository;
  }

  createDocument({ file, owner }) {
    if (!owner) {
      throw new AppError('Cabeçalho X-User-Id é obrigatório.', 400, 'missing_user_id');
    }

    if (!file) {
      throw new AppError('Arquivo é obrigatório para upload.', 400, 'missing_file');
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

    return this.metadataRepository.save(metadata);
  }

  listDocuments({ owner }) {
    if (!owner) {
      throw new AppError('Cabeçalho X-User-Id é obrigatório.', 400, 'missing_user_id');
    }

    return this.metadataRepository.listByOwner(owner);
  }

  async getDocumentDownload({ id, owner }) {
    if (!owner) {
      throw new AppError('Cabeçalho X-User-Id é obrigatório.', 400, 'missing_user_id');
    }

    if (!id) {
      throw new AppError('Identificador do documento é obrigatório.', 400, 'missing_document_id');
    }

    const document = this.metadataRepository.findById(id);
    if (!document) {
      throw new AppError('Documento não encontrado.', 404, 'document_not_found');
    }

    if (document.owner !== owner) {
      throw new AppError('Acesso negado ao documento informado.', 403, 'document_forbidden');
    }

    const fileExists = await this.fileStorageRepository.exists(document.path);
    if (!fileExists) {
      throw new AppError('Arquivo físico não encontrado.', 404, 'file_not_found');
    }

    return document;
  }
}

module.exports = DocumentService;