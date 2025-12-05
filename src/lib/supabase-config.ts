// Supabase configuration
// Get these from: https://app.supabase.com → Your Project → Settings → API

const fallbackUrl = 'https://ixuncdnqgctstxquioum.supabase.co'
const fallbackAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4dW5jZG5xZ2N0c3R4cXVpb3VtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0NDQ0NzAsImV4cCI6MjA3ODAyMDQ3MH0.mydXbGCTBGdk4tu3rDJPIfBBIRHldLJefPIPksZ2yJ4'

export const supabaseConfig = {
  url: import.meta.env.VITE_SUPABASE_URL ?? fallbackUrl,
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? fallbackAnonKey,
}

// Note: For production, use environment variables for better security
// Create a .env file with:
// VITE_SUPABASE_URL=https://ixuncdnqgctstxquioum.supabase.co
// VITE_SUPABASE_ANON_KEY=your_anon_key_here

