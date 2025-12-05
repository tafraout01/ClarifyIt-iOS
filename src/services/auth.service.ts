import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { supabase } from '../lib/supabase'
import type { User, Session } from '@supabase/supabase-js'
import { nativeAuthConfig } from '../lib/native-auth-config'
import { supabaseConfig } from '../lib/supabase-config'
import { generateNoncePair } from '../utils/nonce'
import { debugLog, debugError } from '../utils/debug'

const NONCE_CHARSET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-._'

function getCrypto() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto) {
    return globalThis.crypto
  }
  return undefined
}

function generateNonce(length = 43) {
  const cryptoObj = getCrypto()
  const charset = NONCE_CHARSET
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

// Removed base64UrlToBase64 - no longer needed since we're using hex encoding for nonces

async function exchangeIdTokenWithSupabase(
  provider: 'google' | 'apple',
  idToken: string,
  accessToken?: string | null,
  nonce?: string | null
) {
  const requestBody = {
    provider,
    id_token: idToken,
    ...(accessToken ? { access_token: accessToken } : {}),
    ...(nonce ? { nonce } : {}),
  }
  
  debugLog('[AUTH] Exchange request payload', {
    provider,
    hasIdToken: !!idToken,
    hasAccessToken: !!accessToken,
    hasNonce: !!nonce,
    nonceSample: nonce ? `${nonce.slice(0, 10)}...` : null,
    nonceLength: nonce?.length || 0,
    idTokenSample: idToken ? `${idToken.slice(0, 50)}...` : null,
  })
  
  let response: Response
  try {
    response = await fetch(
      `${supabaseConfig.url}/auth/v1/token?grant_type=id_token`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseConfig.anonKey,
          Authorization: `Bearer ${supabaseConfig.anonKey}`,
        },
        body: JSON.stringify(requestBody),
      }
    )
  } catch (networkError) {
    debugError('[AUTH] Token exchange network error', networkError)
    throw networkError
  }

  if (!response.ok) {
    const rawText = await response.text().catch(() => '')
    let errorPayload: any = {}
    try {
      errorPayload = rawText ? JSON.parse(rawText) : {}
    } catch {
      // ignore JSON parse error
    }

    debugError('[AUTH] Token exchange failed', {
      status: response.status,
      statusText: response.statusText,
      rawText,
      errorPayload,
    })

    // Provide helpful error messages for common issues
    let errorMessage = errorPayload?.message || errorPayload?.error_description || `Token exchange failed (${response.status})`
    
    if (provider === 'apple' && errorPayload?.error_description?.includes('audience')) {
      errorMessage = `Apple authentication failed: Audience mismatch. The token's audience is 'com.clarifyit.app' (App ID), but Supabase expects 'com.clarifyit.app.signin' (Services ID). Please update your Supabase Apple provider configuration to accept 'com.clarifyit.app' as a valid audience, or ensure your Services ID matches the App ID.`
    } else if (provider === 'google' && errorPayload?.error_description?.includes('nonce')) {
      errorMessage = `Google authentication failed: Nonce validation error. This may be a Supabase configuration issue. Please verify your Google OAuth settings in Supabase.`
    }

    throw new Error(errorMessage)
  }

  const payload = await response.json()

  const { error } = await supabase.auth.setSession({
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
  })

  if (error) {
    throw error
  }

  const session = {
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
    expires_in: payload.expires_in,
    expires_at: payload.expires_at,
    token_type: payload.token_type,
    user: payload.user,
  }

  return {
    user: payload.user,
    session,
  }
}

// iOS-only: Native authentication using @capgo/capacitor-social-login
// This keeps the user in-app instead of opening Safari
async function signInWithNativeAuth(provider: 'google' | 'apple') {
  const isIOS = Capacitor.getPlatform() === 'ios'
  if (!isIOS) {
    throw new Error('Native authentication is only available on iOS')
  }

  try {
    const { SocialLogin } = await import('@capgo/capacitor-social-login')
    
    // Initialize SocialLogin with native config
    await SocialLogin.initialize({
      google: nativeAuthConfig.google,
      apple: nativeAuthConfig.apple,
    })

    let idToken: string | null = null
    let accessToken: string | null = null
  let tokenNonce: string | null = null
  let appleNonceInfo: {
    raw: string | null
    hashed: string | null
    padded: string | null
  } = {
    raw: null,
    hashed: null,
    padded: null,
  }

    if (provider === 'google') {
      // Sign out from Google Sign-In first to clear cached credentials
      // This forces the UI to appear on next sign-in
      try {
        await SocialLogin.logout({ provider: 'google' })
        debugLog('[AUTH] Signed out from Google to force UI')
      } catch (logoutError) {
        // Ignore logout errors (might fail if not signed in)
        console.log('[AUTH] Google logout attempt (may have failed if not signed in)')
      }
      const generatedNonce = generateNonce()
      tokenNonce = generatedNonce

      const loginResult = await SocialLogin.login({ 
        provider: 'google', 
        options: {
          // Force account selection and re-authentication to show UI
          forceRefreshToken: true,
          forcePrompt: true,
          nonce: generatedNonce,
        }
      })
      const result = loginResult.result

      // Handle Google response (can be online or offline mode)
      if (result.responseType === 'online') {
        const resultAny = result as any
        const rawNonceFromResult = resultAny?.nonce ?? null
        console.log('[AUTH] Google login result metadata', {
          responseType: result.responseType,
          hasNonceField: !!rawNonceFromResult,
          nonceMatchesGenerated:
            !!rawNonceFromResult && rawNonceFromResult === generatedNonce,
          hasServerAuthCode: !!resultAny?.serverAuthCode,
        })

        idToken = result.idToken
        accessToken = result.accessToken?.token || null
        
        // Log token info for debugging
        console.log('[AUTH] Google token retrieved', {
          hasIdToken: !!idToken,
          hasAccessToken: !!accessToken,
          idTokenLength: idToken?.length,
        })

        // Extract nonce from the ID token payload (Google generates its own)
        // We must use the nonce that Google embedded in the token, not our generated one
        let nonceClaim: string | null = null
        if (idToken) {
          try {
            const [, payloadSegment] = idToken.split('.')
            if (payloadSegment) {
              const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/')
              const decodedString =
                typeof atob === 'function'
                  ? atob(normalized)
                  : typeof globalThis !== 'undefined' &&
                      (globalThis as any).Buffer
                    ? (globalThis as any).Buffer.from(normalized, 'base64').toString('utf-8')
                    : ''
              const decodedPayload = decodedString ? JSON.parse(decodedString) : {}
              nonceClaim = decodedPayload?.nonce ?? null
              
              // Supabase requires: if token has nonce, we must send it; if token has no nonce, we must not send it
              // Extract nonce from token and use it if present
              if (nonceClaim) {
                tokenNonce = nonceClaim
                console.log('[AUTH] Google token decoded - nonce found, will send to Supabase', {
                  nonceSample: `${nonceClaim.slice(0, 6)}...`,
                })
              } else {
                tokenNonce = null
                console.log('[AUTH] Google token decoded - no nonce in token, will not send nonce to Supabase')
              }
            }
          } catch (decodeError) {
            console.log('[AUTH] Failed to decode Google ID token for nonce', decodeError)
            tokenNonce = null
          }
        }
      } else {
        // Offline mode - use serverAuthCode with Supabase
        throw new Error('Google offline mode not supported. Please use online mode.')
      }
    } else {
      // Apple provider
      console.log('[AUTH] Starting Apple Sign-In process...')
      tokenNonce = null

      const socialLoginAny = SocialLogin as any
      const canRetrieveState =
        socialLoginAny && typeof socialLoginAny.retrieveState === 'function'

      if (canRetrieveState) {
        try {
          const state = await socialLoginAny.retrieveState({
            provider: 'apple',
          })
          console.log('[AUTH] Apple retrieveState result', {
            hasIdToken: !!state?.idToken,
            hasAccessToken: !!state?.accessToken,
            stateKeys: state ? Object.keys(state) : [],
          })

          if (state?.idToken) {
            idToken = state.idToken
            accessToken = state.accessToken ?? null
            // In this fallback scenario we don't have the original nonce.
            // Supabase requires the original nonce, so force a re-login instead of using stale state.
            console.warn('[AUTH] Apple retrieveState returned an ID token but original nonce is unavailable. Prompting user to retry.')
            throw new Error('Apple Sign-In session expired. Please try signing in again.')
          }
        } catch (stateError) {
          console.log(
            '[AUTH] Apple retrieveState failed, falling back to login',
            stateError
          )
        }
      } else {
        console.log(
          '[AUTH] Apple retrieveState not available on this device, skipping'
        )
      }

      if (!idToken) {
        // If we still don't have a token, run login with a promise wrapper
        let loginResult: any = null
        // Generate nonce for Apple (required for security)
        const { rawNonce: appleRawNonce, hashedNonce: appleHashedNonce } =
          await generateNoncePair()
        const appleState = generateNonce()

        // Store the raw nonce so Supabase can hash it and compare to the token later
        tokenNonce = appleRawNonce
        appleNonceInfo = {
          raw: appleRawNonce,
          hashed: appleHashedNonce,
          padded: null, // No longer needed - using hex encoding instead of base64url
        }

        console.log('[AUTH] Apple login nonce/state prepared', {
          rawNonceSample: `${appleRawNonce.slice(0, 6)}...`,
          hashedNonceSample: `${appleHashedNonce.slice(0, 6)}...`,
          stateSample: `${appleState.slice(0, 6)}...`,
          note: 'Using SHA-256 hex-encoded nonce (matching Supabase format: fmt.Sprintf("%x", sha256.Sum256(...)))',
        })

        try {
          loginResult = await new Promise<any>((resolve, reject) => {
            SocialLogin.login({
              provider: 'apple',
              options: {
                scopes: ['email', 'name'],
                nonce: appleHashedNonce,
                state: appleState,
              },
            })
              .then((result) => resolve(result))
              .catch((error) => {
                if (error?.result) {
                  resolve({ result: error.result })
                } else {
                  reject(error)
                }
              })
          })

          if (loginResult?.result?.idToken) {
            idToken = loginResult.result.idToken
            accessToken = loginResult.result.accessToken?.token || null
            // Decode token (debug only) to compare nonce
            if (idToken) {
              try {
                const [, payloadSegment] = idToken.split('.')
                if (payloadSegment) {
                  const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/')
                  const decodedString =
                    typeof atob === 'function'
                      ? atob(normalized)
                      : typeof globalThis !== 'undefined' &&
                          (globalThis as any).Buffer
                        ? (globalThis as any).Buffer.from(normalized, 'base64').toString('utf-8')
                        : ''
                  const decodedPayload = decodedString ? JSON.parse(decodedString) : {}
                  const nonceFromToken = decodedPayload?.nonce ?? null

                  console.log('[AUTH] Apple token extracted from login result', {
                    rawNonceSample: `${appleRawNonce.slice(0, 6)}...${appleRawNonce.slice(-4)}`,
                    hashedNonceSample: `${appleHashedNonce.slice(0, 6)}...${appleHashedNonce.slice(-4)}`,
                    tokenNonceSample: nonceFromToken
                      ? `${nonceFromToken.slice(0, 6)}...${nonceFromToken.slice(-4)}`
                      : null,
                    hashedEqualsToken: nonceFromToken === appleHashedNonce,
                    note: 'Comparing raw vs hashed vs token nonce for Supabase debug',
                  })
                }
              } catch (decodeError) {
                console.log('[AUTH] Failed to decode Apple ID token for nonce (debug only)', decodeError)
              }
            }
          }
        } catch (appleLoginError: any) {
          console.log(
            '[AUTH] Apple login error, checking for token in error object',
            {
              errorKeys: appleLoginError ? Object.keys(appleLoginError) : [],
              dataKeys: appleLoginError?.data
                ? Object.keys(appleLoginError.data)
                : [],
              resultKeys: appleLoginError?.result
                ? Object.keys(appleLoginError.result)
                : [],
              hasResult: !!appleLoginError?.result,
              hasIdToken: !!appleLoginError?.idToken,
              errorMessage:
                appleLoginError?.errorMessage || appleLoginError?.message,
            }
          )

          if (appleLoginError?.idToken) {
            idToken = appleLoginError.idToken
            accessToken = appleLoginError.accessToken || null
            console.log('[AUTH] Apple token found in error.idToken')
          } else if (appleLoginError?.result?.idToken) {
            idToken = appleLoginError.result.idToken
            accessToken = appleLoginError.result.accessToken?.token || null
            console.log('[AUTH] Apple token found in error.result.idToken')
          } else if (appleLoginError?.response?.idToken) {
            idToken = appleLoginError.response.idToken
            accessToken = appleLoginError.response.accessToken || null
            console.log('[AUTH] Apple token found in error.response.idToken')
          } else if (appleLoginError?.data?.result?.idToken) {
            idToken = appleLoginError.data.result.idToken
            accessToken = appleLoginError.data.result.accessToken?.token || null
            console.log('[AUTH] Apple token found in error.data.result.idToken')
          } else if (appleLoginError?.data?.idToken) {
            idToken = appleLoginError.data.idToken
            accessToken = appleLoginError.data.accessToken || null
            console.log('[AUTH] Apple token found in error.data.idToken')
          } else {
            const errorString = JSON.stringify(appleLoginError)
            console.log('[AUTH] Raw Apple error:', errorString)

            const idTokenMatch = errorString.match(/"idToken":"([^"]+)"/)
            if (idTokenMatch) {
              idToken = idTokenMatch[1]
              console.log('[AUTH] Apple token extracted from error string')
            } else {
              console.error('[AUTH] No Apple token found in any location')
              throw appleLoginError
            }
          }
          
          // Debug: log nonce embedded in token (Apple hashes the original)
          if (idToken) {
            try {
              const [, payloadSegment] = idToken.split('.')
              if (payloadSegment) {
                const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/')
                const decodedString =
                  typeof atob === 'function'
                    ? atob(normalized)
                    : typeof globalThis !== 'undefined' &&
                        (globalThis as any).Buffer
                      ? (globalThis as any).Buffer.from(normalized, 'base64').toString('utf-8')
                      : ''
                const decodedPayload = decodedString ? JSON.parse(decodedString) : {}
                const nonceFromToken = decodedPayload?.nonce ?? null
                
                console.log('[AUTH] Apple token found in error handler', {
                  rawNonceSample: `${appleRawNonce.slice(0, 6)}...${appleRawNonce.slice(-4)}`,
                  hashedNonceSample: tokenNonce
                    ? `${tokenNonce.slice(0, 6)}...${tokenNonce.slice(-4)}`
                    : null,
                  tokenNonceSample: nonceFromToken
                    ? `${nonceFromToken.slice(0, 6)}...${nonceFromToken.slice(-4)}`
                    : null,
                  hashedEqualsToken: nonceFromToken === tokenNonce,
                  note: 'Token nonce logged for debugging only; keeping hashed nonce for Supabase',
                })
              }
            } catch (decodeError) {
              console.log('[AUTH] Failed to decode Apple ID token for nonce in error handler (debug only)', decodeError)
            }
          }
        }
      }
    }

    if (!idToken) {
      throw new Error('Failed to get ID token from native authentication')
    }

    console.log('[AUTH] Native auth successful, exchanging token with Supabase...')

    // For Apple: Use Supabase's built-in signInWithIdToken() method (recommended for native)
    // For Google: Use custom REST API with nonce
    if (provider === 'apple') {
      const performSupabaseSignIn = async (
        nonceValue: string | undefined
      ): Promise<{ user: User | null; session: Session | null }> => {
        // Extract nonce from ID token for comparison (Supabase requested this)
        let nonceFromIdToken: string | null = null
        try {
          const [, payloadSegment] = idToken.split('.')
          if (payloadSegment) {
            const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/')
            const decodedString =
              typeof atob === 'function'
                ? atob(normalized)
                : typeof globalThis !== 'undefined' &&
                    (globalThis as any).Buffer
                  ? (globalThis as any).Buffer.from(normalized, 'base64').toString('utf-8')
                  : ''
            const decodedPayload = decodedString ? JSON.parse(decodedString) : {}
            nonceFromIdToken = decodedPayload?.nonce ?? null
          }
        } catch (decodeError) {
          console.error('[AUTH] Failed to decode ID token for nonce extraction', decodeError)
        }

        // Log the three values Supabase requested for debugging
        debugLog('[AUTH] ===== SUPABASE DEBUG INFO (for support ticket) =====')
        debugLog('[AUTH] 1. Base nonce sent to signInWithIdToken:', nonceValue || '(undefined)')
        debugLog('[AUTH] 2. SHA-256 hash of base nonce (sent to Apple):', appleNonceInfo.hashed || '(not available)')
        debugLog('[AUTH] 3. Nonce value in ID token (from Apple):', nonceFromIdToken || '(not found)')
        debugLog('[AUTH] Verification: Hash (#2) matches token nonce (#3)?', nonceFromIdToken === appleNonceInfo.hashed)
        debugLog('[AUTH] ====================================================')

        const supabasePayload = {
          provider: 'apple',
          token: idToken,
          nonce: nonceValue,
        }

        debugLog('[AUTH] Using Supabase signInWithIdToken for Apple', {
          hasNonce: !!nonceValue,
          nonceSample: nonceValue ? `${nonceValue.slice(0, 6)}...${nonceValue.slice(-4)}` : null,
          tokenSample: `${idToken.slice(0, 40)}...${idToken.slice(-40)}`,
          tokenLength: idToken.length,
          nonceLength: nonceValue?.length ?? 0,
        })

        debugLog('[AUTH] Supabase payload (debug)', JSON.stringify(supabasePayload))

        const { data, error } = await supabase.auth.signInWithIdToken(supabasePayload)

        if (error) {
          console.error('[AUTH] Supabase signInWithIdToken error', {
            error: error.message,
            status: (error as any).status,
            details: error,
          })
          throw error
        }

        if (!data.session) {
          throw new Error('No session returned from Supabase')
        }

        console.log('[AUTH] Native authentication complete', {
          user: data.user?.email,
        })

        return {
          user: data.user,
          session: data.session,
        }
      }

      try {
        return await performSupabaseSignIn(tokenNonce || undefined)
      } catch (error: any) {
        const isNonceMismatch =
          typeof error?.message === 'string' &&
          error.message.toLowerCase().includes('nonce') &&
          error.message.toLowerCase().includes('mismatch')

        if (
          isNonceMismatch &&
          appleNonceInfo.hashed &&
          (!tokenNonce || tokenNonce !== appleNonceInfo.hashed)
        ) {
          console.warn(
            '[AUTH] Supabase reported nonce mismatch with raw nonce. Retrying with hashed nonce...'
          )
          try {
            return await performSupabaseSignIn(appleNonceInfo.hashed)
          } catch (retryError: any) {
            const retryIsNonceMismatch =
              typeof retryError?.message === 'string' &&
              retryError.message.toLowerCase().includes('nonce') &&
              retryError.message.toLowerCase().includes('mismatch')

            if (retryIsNonceMismatch) {
              if (
                appleNonceInfo.padded &&
                appleNonceInfo.padded !== appleNonceInfo.hashed &&
                appleNonceInfo.padded !== tokenNonce
              ) {
                console.warn(
                  '[AUTH] Supabase still rejecting hashed nonce. Retrying with padded base64 nonce...'
                )
                try {
                  return await performSupabaseSignIn(appleNonceInfo.padded)
                } catch (paddedError: any) {
                  const paddedIsNonceMismatch =
                    typeof paddedError?.message === 'string' &&
                    paddedError.message.toLowerCase().includes('nonce') &&
                    paddedError.message.toLowerCase().includes('mismatch')

                  if (!paddedIsNonceMismatch) {
                    throw paddedError
                  }
                  console.warn(
                    '[AUTH] Padded base64 nonce also rejected. Falling back to REST exchange attempts...'
                  )
                }
              } else {
                console.warn(
                  '[AUTH] Supabase still rejecting hashed nonce. Falling back to REST exchange without nonce.'
                )
              }

              console.warn(
                '[AUTH] Supabase still rejecting hashed nonce. Falling back to REST exchange attempts.'
              )
              const restAttempts = [
                { label: 'hashed', value: appleNonceInfo.hashed },
                { label: 'padded', value: appleNonceInfo.padded },
                { label: 'none', value: undefined },
              ]

              let lastError: any = null
              for (const attempt of restAttempts) {
                try {
                  console.warn(
                    `[AUTH] Attempting REST exchange with ${attempt.label} nonce.`
                  )
                  return await exchangeIdTokenWithSupabase(
                    'apple',
                    idToken,
                    undefined,
                    attempt.value ?? undefined
                  )
                } catch (restError) {
                  lastError = restError
                  console.error(
                    `[AUTH] REST exchange failed with ${attempt.label} nonce.`,
                    restError
                  )
                }
              }

              if (lastError) {
                throw lastError
              }
            }

            throw retryError
          }
        }

        throw error
      }
    } else {
      // For Google: Use custom REST API
      console.log('[AUTH] Preparing token exchange', {
        provider,
        hasAccessToken: !!accessToken,
        hasNonce: !!tokenNonce,
        nonceSample: tokenNonce ? `${tokenNonce.slice(0, 6)}...` : null,
        note: tokenNonce 
          ? 'Google: Sending nonce from ID token to Supabase'
          : 'Google: No nonce in token, not sending to Supabase',
      })

      const exchangeResult = await exchangeIdTokenWithSupabase(
        provider,
        idToken,
        accessToken,
        tokenNonce
      )

      if (!exchangeResult.session) {
        throw new Error('No session returned from Supabase')
      }

      console.log('[AUTH] Native authentication complete', {
        user: exchangeResult.session.user.email,
      })

      return exchangeResult
    }
  } catch (error) {
    console.error('[AUTH] Native authentication error', error)
    throw error
  }
}

// Use OAuth redirect flow for all platforms (native and web)
// This is more reliable than signInWithIdToken for native apps
async function signInWithOAuthRedirect(provider: 'google' | 'apple') {
  // For native platforms, use deep link directly
  // Safari will stay open but Browser.close() in deepLinkHandler will close it when callback is received
  const redirectTo = Capacitor.isNativePlatform()
    ? 'clarifyit://auth-callback' // Direct deep link - opens app automatically
    : `${window.location.origin}/auth-callback`

  console.log('[AUTH] Starting OAuth redirect flow', { provider, redirectTo })

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { 
      redirectTo,
      queryParams: provider === 'apple' 
        ? {
            // Explicitly tell Apple NOT to force re-authentication
            // Use 'none' to silently authenticate if session exists
            response_mode: 'query',
            // Don't include prompt parameter - let Apple decide based on session
            // Don't include login_hint or any other parameters that might force prompts
          }
        : {
            access_type: 'offline',
            prompt: 'consent',
          },
    },
  })

  if (error) {
    console.error('[AUTH] OAuth redirect error', error)
    throw error
  }

  // For native platforms, manually open the OAuth URL in Safari using Browser plugin
  // Supabase returns { url } which contains the OAuth provider URL
  // Browser plugin is required for iOS - window.open() is blocked by iOS security
  if (Capacitor.isNativePlatform() && data?.url) {
    console.log('[AUTH] Opening OAuth URL in Safari via Browser plugin', data.url.substring(0, 100) + '...')
    
    try {
      // Use Capacitor Browser plugin to open EXTERNAL Safari
      // External Safari is required for deep link redirects to work properly
      // When OAuth completes, it will redirect to deep link which opens the app
      await Browser.open({
        url: data.url,
        // Don't use presentationStyle - it forces in-app browser which blocks deep links
        // Don't use windowName - not needed for external Safari
      })
      
      console.log('[AUTH] Browser opened successfully - waiting for OAuth callback')
    } catch (browserError) {
      console.error('[AUTH] Failed to open Browser', browserError)
      throw new Error('Failed to open Safari. Please try again.')
    }
    
    // Return the data so AuthPage knows OAuth redirect is in progress
    return data
  }

  return data
}

// Supabase Auth helper functions
export async function signInWithGoogle() {
  const isIOS = Capacitor.getPlatform() === 'ios'
  
  console.log('[AUTH] signInWithGoogle invoked', {
    isNativePlatform: Capacitor.isNativePlatform(),
    platform: Capacitor.getPlatform(),
  })
  
  // iOS: Try native authentication first (stays in-app)
  if (isIOS) {
    try {
      return await signInWithNativeAuth('google')
    } catch (error) {
      console.error('[AUTH] Native Google sign-in failed', error)
      // Don't fall back to OAuth redirect on iOS - throw error to show user
      // OAuth redirect opens Safari which we want to avoid
      throw new Error('Google Sign-In failed. Please try again.')
    }
  }
  
  // Web/Android: Use OAuth redirect flow
  return await signInWithOAuthRedirect('google')
}

export async function signInWithApple() {
  const isIOS = Capacitor.getPlatform() === 'ios'

  debugLog('[AUTH] signInWithApple invoked', {
    isNativePlatform: Capacitor.isNativePlatform(),
    platform: Capacitor.getPlatform(),
  })

  // iOS: Try native authentication first to keep users in-app
  if (isIOS) {
    try {
      return await signInWithNativeAuth('apple')
    } catch (error) {
      debugError('[AUTH] Native Apple sign-in failed', error)
      // Avoid automatically falling back to Safari; show error instead
      // so the user remains aware of the failure in-app.
      throw new Error('Apple Sign-In failed. Please try again.')
    }
  }

  // Web/Android: Use OAuth redirect flow
  return await signInWithOAuthRedirect('apple')
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  
  if (error) throw error
  return data
}

export async function signUpWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })
  
  if (error) throw error
  return {
    user: data.user,
    requiresEmailConfirmation: !data.session,
  }
}

export async function logout() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function getCurrentUser(): Promise<User | null> {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession()
  return session
}

// Listen to auth state changes
export function onAuthStateChange(callback: (user: User | null) => void) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null)
  })
}

export async function resetPassword(email: string) {
  const redirectTo = Capacitor.isNativePlatform()
    ? 'clarifyit://login?mode=login'
    : `${window.location.origin}/login?mode=login`
    
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  })
  if (error) throw error
}
