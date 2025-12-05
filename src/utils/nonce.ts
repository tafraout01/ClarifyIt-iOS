declare const Buffer: any

const DEFAULT_CHARSET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-._'

function getGlobalCrypto(): Crypto | undefined {
  if (typeof globalThis !== 'undefined' && globalThis.crypto) {
    return globalThis.crypto as Crypto
  }
  return undefined
}

export function generateRandomString(length = 43, charset = DEFAULT_CHARSET): string {
  const cryptoObj = getGlobalCrypto()
  const result: string[] = new Array(length)

  if (cryptoObj?.getRandomValues) {
    const randomValues = new Uint8Array(length)
    cryptoObj.getRandomValues(randomValues)
    for (let i = 0; i < length; i++) {
      result[i] = charset[randomValues[i] % charset.length]
    }
  } else {
    for (let i = 0; i < length; i++) {
      const randomIndex = Math.floor(Math.random() * charset.length)
      result[i] = charset[randomIndex]
    }
  }

  return result.join('')
}

async function sha256Bytes(message: string): Promise<Uint8Array> {
  const cryptoObj = getGlobalCrypto()
  if (!cryptoObj?.subtle) {
    throw new Error('SHA-256 is not supported in this environment')
  }

  const encoded = new TextEncoder().encode(message)
  const hashBuffer = await cryptoObj.subtle.digest('SHA-256', encoded)
  return new Uint8Array(hashBuffer)
}

// Removed base64UrlEncode - no longer needed since we're using hex encoding for nonces to match Supabase's format

/**
 * Encode bytes as hexadecimal string (lowercase)
 * This matches Supabase's expected format: fmt.Sprintf("%x", sha256.Sum256(...))
 */
function hexEncode(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function generateNoncePair(length = 43): Promise<{
  rawNonce: string
  hashedNonce: string
}> {
  const rawNonce = generateRandomString(length)
  const hashedBytes = await sha256Bytes(rawNonce)
  // Use hex encoding to match Supabase's expected format
  // Supabase calculates: fmt.Sprintf("%x", sha256.Sum256([]byte(nonceBase)))
  // This produces a lowercase hex string
  const hashedNonce = hexEncode(hashedBytes)
  return { rawNonce, hashedNonce }
}

export async function hashNonce(rawNonce: string): Promise<string> {
  const hashedBytes = await sha256Bytes(rawNonce)
  // Use hex encoding to match Supabase's expected format
  return hexEncode(hashedBytes)
}

