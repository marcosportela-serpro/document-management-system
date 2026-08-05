const path = require('node:path');
const fs = require('node:fs/promises');
const { constants } = require('node:fs');

const SUPPORTED_SIGNATURES = [
  {
    mimeType: 'application/pdf',
    signature: Buffer.from('%PDF-'),
  },
  {
    mimeType: 'image/png',
    signature: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  },
  {
    mimeType: 'image/jpeg',
    signature: Buffer.from([0xff, 0xd8, 0xff]),
  },
];

class FileStorageRepository {
  constructor({ storageDir }) {
    this.storageDir = path.resolve(storageDir);
  }

  resolveStoredFilePath(storedName) {
    const normalizedName = path.basename(storedName || '');
    if (!normalizedName || normalizedName !== storedName) {
      return null;
    }

    const filePath = path.resolve(this.storageDir, normalizedName);
    const storagePrefix = `${this.storageDir}${path.sep}`;

    if (filePath !== this.storageDir && !filePath.startsWith(storagePrefix)) {
      return null;
    }

    return filePath;
  }

  async existsByStoredName(storedName) {
    const filePath = this.resolveStoredFilePath(storedName);
    if (!filePath) {
      return false;
    }

    try {
      await fs.access(filePath, constants.F_OK);
      return true;
    } catch {
      return false;
    }
  }

  async deleteByStoredName(storedName) {
    const filePath = this.resolveStoredFilePath(storedName);
    if (!filePath) {
      return;
    }

    try {
      await fs.unlink(filePath);
    } catch (error) {
      if (error && error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  async detectMimeTypeBySignature(storedName) {
    const filePath = this.resolveStoredFilePath(storedName);
    if (!filePath) {
      return null;
    }

    const fileHandle = await fs.open(filePath, 'r');

    try {
      const buffer = Buffer.alloc(8);
      const { bytesRead } = await fileHandle.read(buffer, 0, buffer.length, 0);
      const contentSlice = buffer.subarray(0, bytesRead);

      const match = SUPPORTED_SIGNATURES.find(({ signature }) => contentSlice.subarray(0, signature.length).equals(signature));
      return match ? match.mimeType : null;
    } finally {
      await fileHandle.close();
    }
  }
}

module.exports = FileStorageRepository;