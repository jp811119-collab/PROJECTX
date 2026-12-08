const PBKDF2_ITERATIONS = 150_000
const SALT_BYTES = 16
const HASH_BITS = 256

const encoder = new TextEncoder()

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function assertCrypto(): SubtleCrypto {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error(
      'A criptografia segura não está disponível neste contexto. Abra o Aurum por localhost ou HTTPS.',
    )
  }
  return crypto.subtle
}

export function createSalt(): string {
  const bytes = new Uint8Array(SALT_BYTES)
  crypto.getRandomValues(bytes)
  return toBase64(bytes)
}

export async function hashPassword(
  password: string,
  salt = createSalt(),
): Promise<{ hash: string; salt: string }> {
  const subtle = assertCrypto()
  const keyMaterial = await subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: fromBase64(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    HASH_BITS,
  )
  return { hash: toBase64(new Uint8Array(bits)), salt }
}

export async function verifyPassword(
  password: string,
  expectedHash: string,
  salt: string,
): Promise<boolean> {
  try {
    const { hash } = await hashPassword(password, salt)
    if (hash.length !== expectedHash.length) return false
    let difference = 0
    for (let index = 0; index < hash.length; index += 1) {
      difference |= hash.charCodeAt(index) ^ expectedHash.charCodeAt(index)
    }
    return difference === 0
  } catch {
    return false
  }
}

export const normalizeEmail = (email: string): string => email.trim().toLowerCase()

export function isEmailValid(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email))
}

export function passwordStrength(password: string): {
  score: number
  label: string
  tone: 'negative' | 'warning' | 'positive'
} {
  if (!password) return { score: 0, label: 'Vazia', tone: 'negative' }
  let score = 0
  if (password.length >= 6) score += 1
  if (password.length >= 10) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1
  if (score <= 2) return { score, label: 'Fraca', tone: 'negative' }
  if (score <= 3) return { score, label: 'Média', tone: 'warning' }
  return { score, label: 'Forte', tone: 'positive' }
}
