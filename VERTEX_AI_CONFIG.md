# Vertex AI Configuration - Working Setup

## Current Working Configuration

This document tracks the working Vertex AI setup for ClarifyIt to ensure stability.

### Supabase Secrets (Required)

The following secrets must be set in Supabase:

1. **VERTEX_SERVICE_ACCOUNT** - JSON key from Google Cloud service account
   - Service account: `clarifyit-supabase-clarifyit-v@clarifyit-supabase.iam.gserviceaccount.com`
   - Role: `Vertex AI User`
   - Location: Google Cloud Console → IAM & Admin → Service Accounts

2. **VERTEX_PROJECT_ID** - Google Cloud project ID
   - Value: `clarifyit-supabase`

3. **VERTEX_LOCATION** - Vertex AI region
   - Value: `us-central1`

4. **EDGE_GEMINI_API_KEY** - Fallback API key (optional, used if Vertex fails)
   - Value: Set in Supabase Dashboard → Edge Functions → Secrets
   - Note: Do not commit API keys to version control

### Working Model Configuration

- **Analyst Model (Vertex)**: `gemini-2.5-flash`
- **Tutor Model (Vertex)**: `gemini-2.5-flash`
- **Fallback API Models**: `gemini-1.5-flash` (analyst), `gemini-1.5-pro` (tutor)

### Google Cloud Setup

1. **Billing**: Must be enabled on project `clarifyit-supabase`
2. **Vertex AI API**: Must be enabled
3. **Gemini Models**: Must be enabled in Vertex AI (Gemini 2.5 Flash)

### Verification

To verify the setup is working:

```bash
# Check secrets are set
supabase secrets list --project-ref ixuncdnqgctstxquioum

# Verify VERTEX_SERVICE_ACCOUNT has a non-empty digest (not e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855)
# Verify VERTEX_PROJECT_ID is set
# Verify VERTEX_LOCATION is set
```

### Troubleshooting

If analysis stops working:

1. **Check Supabase logs**: Edge Functions → analyze → Logs
2. **Verify billing is enabled**: Google Cloud Console → Billing
3. **Verify Vertex AI is enabled**: Google Cloud Console → Vertex AI
4. **Verify service account has correct role**: IAM & Admin → Service Accounts
5. **Check model availability**: The function uses `gemini-2.5-flash` by default

### Important Notes

- The function automatically uses Vertex AI if `VERTEX_SERVICE_ACCOUNT` is set
- If Vertex fails, it falls back to the Gemini API key
- JSON responses are automatically extracted from markdown code blocks if present
- Prompts explicitly request raw JSON (no markdown wrapping)

### Last Verified

- Date: November 11, 2025
- Status: ✅ Working
- Model: Gemini 2.5 Flash via Vertex AI
- Region: us-central1

