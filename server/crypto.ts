import { createECDH, createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = 'aes-256-gcm';

export class CryptoService {
  private ecdh: ReturnType<typeof createECDH>;
  
  constructor() {
    this.ecdh = createECDH('secp256k1');
    this.ecdh.generateKeys();
  }

  getPublicKey(): string {
    return this.ecdh.getPublicKey('hex');
  }

  computeSharedSecret(peerPublicKey: string): Buffer {
    return this.ecdh.computeSecret(peerPublicKey, 'hex');
  }

  encrypt(text: string, sharedSecret: Buffer): { encrypted: string; iv: string; authTag: string } {
    const iv = randomBytes(16);
    const cipher = createCipheriv(ALGORITHM, sharedSecret.slice(0, 32), iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return {
      encrypted,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex'),
    };
  }

  decrypt(encrypted: string, sharedSecret: Buffer, iv: string, authTag: string): string {
    const decipher = createDecipheriv(
      ALGORITHM,
      sharedSecret.slice(0, 32),
      Buffer.from(iv, 'hex')
    );
    
    decipher.setAuthTag(Buffer.from(authTag, 'hex'));
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}

export const cryptoService = new CryptoService();
