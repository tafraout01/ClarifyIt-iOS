#!/usr/bin/env node

/**
 * Replay an Apple id_token + nonce pair directly against Supabase.
 *
 * Usage (set env vars before running):
 *   SUPABASE_URL="https://xxxx.supabase.co" \
 *   SUPABASE_ANON_KEY="xxxxxxxx" \
 *   APPLE_ID_TOKEN="eyJ..." \
 *   APPLE_NONCE="hashedNonceHere" \
 *   node scripts/replay-apple-token.mjs
 */

const {
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  APPLE_ID_TOKEN,
  APPLE_NONCE,
} = process.env

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !APPLE_ID_TOKEN || !APPLE_NONCE) {
  console.error(
    'Missing env vars. Please set SUPABASE_URL, SUPABASE_ANON_KEY, APPLE_ID_TOKEN, APPLE_NONCE.'
  )
  process.exit(1)
}

const body = {
  provider: 'apple',
  token: APPLE_ID_TOKEN,
  nonce: APPLE_NONCE,
}

async function main() {
  console.log('Sending replay request to Supabase...')
  console.log('Token length:', APPLE_ID_TOKEN.length)
  console.log('Nonce length:', APPLE_NONCE.length)

  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=id_token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  })

  const text = await response.text()
  console.log('Status:', response.status, response.statusText)
  console.log('Response body:', text)
}

main().catch((err) => {
  console.error('Replay failed:', err)
  process.exit(1)
})

