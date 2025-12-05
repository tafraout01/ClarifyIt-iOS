/**
 * Environment variable validation
 * Validates required environment variables and logs warnings in development
 * Does not break the app - uses fallbacks when available
 */

import { debugWarn, debugLog } from '../utils/debug'

interface EnvConfig {
  name: string
  value: string | undefined
  required: boolean
  fallback?: string
  description: string
}

/**
 * Validate environment variables
 * Returns true if all required vars are present, false otherwise
 * Logs warnings in development mode
 */
export function validateEnvironmentVariables(): boolean {
  const isDev = import.meta.env.DEV
  const envVars: EnvConfig[] = [
    {
      name: 'VITE_SUPABASE_URL',
      value: import.meta.env.VITE_SUPABASE_URL,
      required: true,
      fallback: 'https://ixuncdnqgctstxquioum.supabase.co',
      description: 'Supabase project URL',
    },
    {
      name: 'VITE_SUPABASE_ANON_KEY',
      value: import.meta.env.VITE_SUPABASE_ANON_KEY,
      required: true,
      fallback: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4dW5jZG5xZ2N0c3R4cXVpb3VtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0NDQ0NzAsImV4cCI6MjA3ODAyMDQ3MH0.mydXbGCTBGdk4tu3rDJPIfBBIRHldLJefPIPksZ2yJ4',
      description: 'Supabase anonymous key',
    },
    {
      name: 'VITE_REVENUECAT_IOS_API_KEY',
      value: import.meta.env.VITE_REVENUECAT_IOS_API_KEY,
      required: false,
      description: 'RevenueCat iOS API key (required for iOS payments)',
    },
    {
      name: 'VITE_REVENUECAT_ANDROID_API_KEY',
      value: import.meta.env.VITE_REVENUECAT_ANDROID_API_KEY,
      required: false,
      description: 'RevenueCat Android API key (required for Android payments)',
    },
    {
      name: 'VITE_GEMINI_API_KEY',
      value: import.meta.env.VITE_GEMINI_API_KEY,
      required: false,
      description: 'Google Gemini API key (for AI features)',
    },
  ]

  let allValid = true
  const missing: EnvConfig[] = []
  const usingFallback: EnvConfig[] = []

  envVars.forEach((envVar) => {
    if (!envVar.value) {
      if (envVar.required) {
        missing.push(envVar)
        allValid = false
      } else {
        // Optional but missing
        if (isDev) {
          debugWarn(`[Env] Optional env var missing: ${envVar.name} - ${envVar.description}`)
        }
      }
    } else if (envVar.fallback && envVar.value === envVar.fallback) {
      // Using fallback value
      usingFallback.push(envVar)
      if (isDev) {
        debugWarn(`[Env] Using fallback for ${envVar.name}. Set ${envVar.name} in .env for production.`)
      }
    }
  })

  // Log results
  if (isDev) {
    if (missing.length > 0) {
      console.error('[Env] ❌ Missing required environment variables:')
      missing.forEach((envVar) => {
        console.error(`  - ${envVar.name}: ${envVar.description}`)
        if (envVar.fallback) {
          console.error(`    Using fallback: ${envVar.fallback.substring(0, 20)}...`)
        }
      })
    } else {
      debugLog('[Env] ✅ All required environment variables are set')
    }

    if (usingFallback.length > 0) {
      debugWarn('[Env] ⚠️  Using fallback values (set env vars for production):')
      usingFallback.forEach((envVar) => {
        debugWarn(`  - ${envVar.name}`)
      })
    }
  }

  // In production, only log critical missing vars
  if (!isDev && missing.length > 0) {
    console.error('[Env] Missing required environment variables. Some features may not work correctly.')
  }

  return allValid
}

/**
 * Get environment variable with fallback
 */
export function getEnvVar(name: string, fallback?: string): string | undefined {
  const value = import.meta.env[name]
  if (value) return value
  return fallback
}

/**
 * Check if running in production
 */
export function isProduction(): boolean {
  return import.meta.env.PROD
}

/**
 * Check if running in development
 */
export function isDevelopment(): boolean {
  return import.meta.env.DEV
}

