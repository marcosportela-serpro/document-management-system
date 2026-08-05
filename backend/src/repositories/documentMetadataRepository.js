class DocumentMetadataRepository {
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
}

module.exports = DocumentMetadataRepository;