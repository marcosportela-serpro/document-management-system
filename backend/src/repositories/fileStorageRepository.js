const fs = require('node:fs/promises');

class FileStorageRepository {
  async exists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = FileStorageRepository;