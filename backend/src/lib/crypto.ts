import crypto from "crypto";
const Algo='aes-256-gcm';

function getKey() : Buffer{
    const secret = process.env.ENCRYPTION_KEY || 'hell No';
    return crypto.createHash('sha-256').update(secret).digest();
}

export function encrypt(plainText: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(Algo, getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decrypt(payload : string) : string{
    const parts=payload.split(':');
    if(parts.length!==3){
        throw new Error('invalid payload');
    }
    const [ivHex,authTagHex,encryptedHex]=parts;
    const iv= Buffer.from(ivHex,'hex');
    const authTag= Buffer.from(authTagHex,'hex');
    const encrypted= Buffer.from(encryptedHex,'hex');
    const decipher=crypto.createDecipheriv(Algo,getKey(),iv);
    decipher.setAuthTag(authTag);
    const plaintext=Buffer.concat([decipher.update(encrypted),decipher.final()]);
    return plaintext.toString('utf8');
}