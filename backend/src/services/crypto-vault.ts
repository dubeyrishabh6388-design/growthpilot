import crypto from 'crypto';

export interface EncryptedPayload {
  encrypted: string;
  iv: string;
  tag: string;
  keyVersion: number;
}

export class CryptoVault {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly IV_LENGTH = 12; // 96-bit IV recommended for GCM
  private static readonly TAG_LENGTH = 16; // 128-bit authentication tag

  /**
   * Resolve and validate master encryption key for the given key version.
   * Throws a fail-secure error if key is missing or invalid length.
   */
  private static getKey(keyVersion: number = 1): Buffer {
    let rawKey = process.env.SOCIAL_ENCRYPTION_KEY;
    if (keyVersion > 1) {
      rawKey = process.env[`SOCIAL_ENCRYPTION_KEY_V${keyVersion}`] || rawKey;
    }

    if (!rawKey) {
      throw new Error('VAULT_KEY_MISSING: Master encryption key SOCIAL_ENCRYPTION_KEY is not configured');
    }

    // Support 64-char hex string or 32-char raw string
    let keyBuffer: Buffer;
    if (rawKey.length === 64 && /^[0-9a-fA-F]+$/.test(rawKey)) {
      keyBuffer = Buffer.from(rawKey, 'hex');
    } else if (Buffer.byteLength(rawKey, 'utf8') === 32) {
      keyBuffer = Buffer.from(rawKey, 'utf8');
    } else {
      throw new Error('VAULT_KEY_INVALID: Master encryption key must be 32 bytes (64 hex characters or 32 UTF-8 bytes)');
    }

    return keyBuffer;
  }

  /**
   * Encrypts sensitive string using AES-256-GCM with a unique 12-byte IV per invocation.
   */
  public static encrypt(plaintext: string, keyVersion: number = 1): EncryptedPayload {
    if (typeof plaintext !== 'string') {
      throw new Error('ENCRYPTION_ERROR: Plaintext must be a string');
    }

    const key = this.getKey(keyVersion);
    const iv = crypto.randomBytes(this.IV_LENGTH);

    const cipher = crypto.createCipheriv(this.ALGORITHM, key, iv);
    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const tag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
      keyVersion,
    };
  }

  /**
   * Decrypts ciphertext and verifies authentication tag integrity.
   * Throws if tampered, wrong key, or wrong tag without leaking secret details.
   */
  public static decrypt(
    encryptedHex: string,
    ivHex: string,
    tagHex: string,
    keyVersion: number = 1
  ): string {
    if (!encryptedHex || !ivHex || !tagHex) {
      throw new Error('DECRYPTION_ERROR: Missing required decryption parameters (ciphertext, iv, or tag)');
    }

    try {
      const key = this.getKey(keyVersion);
      const iv = Buffer.from(ivHex, 'hex');
      const tag = Buffer.from(tagHex, 'hex');

      if (iv.length !== this.IV_LENGTH) {
        throw new Error('INVALID_IV_LENGTH');
      }
      if (tag.length !== this.TAG_LENGTH) {
        throw new Error('INVALID_TAG_LENGTH');
      }

      const decipher = crypto.createDecipheriv(this.ALGORITHM, key, iv);
      decipher.setAuthTag(tag);

      let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (err: any) {
      // Intentionally sanitize error so cryptographic details or internal stack do not leak
      throw new Error('DECRYPTION_FAILED: Ciphertext authentication or decryption failed. Token may be corrupted or key rotated.');
    }
  }

  /**
   * Validates whether current vault master key is configured and functional.
   */
  public static isConfigured(): boolean {
    try {
      this.getKey(1);
      return true;
    } catch {
      return false;
    }
  }
}
