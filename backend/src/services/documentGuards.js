const { AppError } = require('./errors');

function ensureOwner(owner) {
  if (!owner) {
    throw new AppError('Cabecalho X-User-Id e obrigatorio.', 400, 'missing_user_id');
  }
}

function ensureUploadFile(file) {
  if (!file) {
    throw new AppError('Arquivo e obrigatorio para upload.', 400, 'missing_file');
  }
}

function ensureDocumentId(id) {
  if (!id) {
    throw new AppError('Identificador do documento e obrigatorio.', 400, 'missing_document_id');
  }
}

function ensureDocumentFound(document) {
  if (!document) {
    throw new AppError('Documento nao encontrado.', 404, 'document_not_found');
  }
}

function ensureDocumentOwnership(document, owner) {
  if (document.owner !== owner) {
    throw new AppError('Acesso negado ao documento informado.', 403, 'document_forbidden');
  }
}

function ensureStoredPath(filePath) {
  if (!filePath) {
    throw new AppError('Documento com caminho invalido no armazenamento.', 500, 'invalid_stored_file_path');
  }
}

module.exports = {
  ensureOwner,
  ensureUploadFile,
  ensureDocumentId,
  ensureDocumentFound,
  ensureDocumentOwnership,
  ensureStoredPath,
};
