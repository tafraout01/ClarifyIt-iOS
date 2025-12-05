# Quick Guide: Add OpenAI API Key to Supabase

## Step 1: Get Your OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Sign in to your OpenAI account (or create one if needed)
3. Click **"Create new secret key"**
4. Name it (e.g., "ClarifyIt Audio Transcription")
5. **Copy the key immediately** - it starts with `sk-` and you won't see it again!

## Step 2: Add Key to Supabase

### Option A: Using Supabase Dashboard (Easiest)

1. Go to: https://supabase.com/dashboard/project/ixuncdnqgctstxquioum
2. Click on **"Project Settings"** (gear icon in sidebar)
3. Scroll down to **"Edge Functions"** section
4. Click on **"Secrets"** tab
5. Click **"Add new secret"**
6. Fill in:
   - **Name**: `EDGE_OPENAI_API_KEY`
   - **Value**: Paste your OpenAI API key (starts with `sk-`)
7. Click **"Save"**

### Option B: Using Supabase CLI

Run this command (replace `YOUR_API_KEY_HERE` with your actual key):

```bash
supabase secrets set EDGE_OPENAI_API_KEY=YOUR_API_KEY_HERE --project-ref ixuncdnqgctstxquioum
```

**Note**: You may need to login first:
```bash
supabase login
```

## Step 3: Verify It's Working

1. Go back to your app
2. Upload a short audio file (1-2 minutes)
3. Check Supabase logs (Edge Functions → Logs) to see:
   - `[Whisper] Transcribing audio file...`
   - `[Whisper] Transcription successful`
4. The transcribed text should appear in your analysis results

## Troubleshooting

- **"Not configured" error**: Make sure the secret name is exactly `EDGE_OPENAI_API_KEY` (case-sensitive)
- **API key invalid**: Check that your OpenAI API key is correct and hasn't been revoked
- **Billing issues**: Make sure your OpenAI account has billing enabled (required for API access)

## Cost

- OpenAI Whisper: ~$0.006 per minute of audio
- A 1-minute audio file costs about $0.006 (less than a cent)
- Very affordable for most use cases

