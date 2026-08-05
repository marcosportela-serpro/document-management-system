const fs = require('node:fs/promises');

class DocumentsRepository {
  constructor() {
    this.documentsById = new Map();
  }

  save(metadata) {
    this.documentsById.set(metadata.id, metadata);
    return metadata;
  }

  findById(id) {
    return this.documentsById.get(id) || null;
  }

  listByOwner(owner) {
    return Array.from(this.documentsById.values())
      .filter((document) => document.owner === owner)
      .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
  }

  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = DocumentsRepository;