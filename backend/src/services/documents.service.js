const crypto = require('node:crypto');
const { AppError } = require('./errors');
const {
  ensureOwner,
  ensureUploadFile,
  ensureDocumentId,
  ensureDocumentFound,
  ensureDocumentOwnership,
  ensureStoredPath,
} = require('./documentGuards');

class DocumentsService {
  constructor({ metadataRepository, fileStorageRepository, allowedMimeTypes }) {
    this.metadataRepository = metadataRepository;
    this.fileStorageRepository = fileStorageRepository;
    this.allowedMimeTypes = new Set(allowedMimeTypes);
  }

  async createDocument({ file, owner }) {
    ensureOwner(owner);
    ensureUploadFile(file);

    await this.validateUploadedFile(file);
    return this.metadataRepository.save(this.buildMetadata(file, owner));
  }

  listDocuments({ owner }) {
    ensureOwner(owner);

    return this.metadataRepository.listByOwner(owner);
  }

  async getDownloadPayload({ id, owner }) {
    ensureOwner(owner);
    ensureDocumentId(id);

    const document = this.getDocumentById(id);
    ensureDocumentOwnership(document, owner);

    const filePath = this.fileStorageRepository.resolveStoredFilePath(document.storedName);
    ensureStoredPath(filePath);

    const fileExists = await this.fileStorageRepository.existsByStoredName(document.storedName);
    if (!fileExists) {
      throw new AppError('Arquivo fisico nao encontrado.', 404, 'file_not_found');
    }

    return {
      ...document,
      path: filePath,
    };
  }

  buildMetadata(file, owner) {
    return {
      id: crypto.randomUUID(),
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      owner,
    };
  }

  async validateUploadedFile(file) {
    const signatureMimeType = await this.fileStorageRepository.detectMimeTypeBySignature(file.filename);

    if (!signatureMimeType || !this.allowedMimeTypes.has(signatureMimeType)) {
      await this.fileStorageRepository.deleteByStoredName(file.filename);
      throw new AppError('Conteudo do arquivo nao suportado.', 415, 'unsupported_media_type');
    }

    if (file.mimetype !== signatureMimeType) {
      await this.fileStorageRepository.deleteByStoredName(file.filename);
      throw new AppError('Tipo declarado do arquivo nao confere com o conteudo enviado.', 415, 'mime_type_mismatch');
    }
  }

  getDocumentById(id) {
    const document = this.metadataRepository.findById(id);
    ensureDocumentFound(document);
    return document;
  }
}

module.exports = DocumentsService;