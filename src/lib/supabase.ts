import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { Capacitor } from '@capacitor/core'
import { supabaseConfig } from './supabase-config'

// Create Supabase client
// Supabase works seamlessly with both web and mobile (Capacitor)
export const supabase: SupabaseClient = createClient(
  supabaseConfig.url,
  supabaseConfig.anonKey,
  {
    auth: {
      // For mobile apps, use local storage for persistence
      // Capacitor apps can use localStorage in the webview
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: !Capacitor.isNativePlatform(), // Only detect URL on web
    },
  }
)

if (import.meta.env.DEV) {
  console.log('[Supabase] Client initialized')
  console.log('[Supabase] Platform:', Capacitor.isNativePlatform() ? 'Native' : 'Web')
}

// Export auth and storage for convenience
export const auth = supabase.auth
export const storage = supabase.storage
