# Audio Transcription Setup Guide

## Overview

Audio transcription has been implemented using OpenAI Whisper API. When users upload audio files, they are automatically transcribed before analysis, and the transcribed text is included in the study material analysis.

## Implementation Details

### Features Added

1. **Automatic Audio Transcription**
   - Detects audio files during upload (any file with `audio/*` MIME type)
   - Transcribes audio using OpenAI Whisper API
   - Includes transcribed text in the analysis notes
   - Supports all audio formats supported by Whisper (MP3, WAV, M4A, etc.)

2. **Error Handling**
   - Gracefully handles transcription failures
   - Continues processing other files even if one transcription fails
   - Provides clear error messages in logs

3. **Performance**
   - 5-minute timeout for large audio files
   - Auto-detects audio language (supports any language)
   - Memory-efficient processing

## Required Setup

### 1. Get OpenAI API Key

1. Go to [OpenAI Platform](https://platform.openai.com/)
2. Sign in or create an account
3. Navigate to **API Keys** section
4. Click **"Create new secret key"**
5. Copy the API key (you'll only see it once)

### 2. Add API Key to Supabase

#### Option A: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard: https://supabase.com/dashboard/project/ixuncdnqgctstxquioum
2. Navigate to **Edge Functions** → **Settings** (or **Project Settings** → **Edge Functions**)
3. Scroll down to **Secrets** section
4. Add a new secret:
   - **Name**: `EDGE_OPENAI_API_KEY`
   - **Value**: Your OpenAI API key (starts with `sk-`)
5. Click **Save**

#### Option B: Using Supabase CLI

```bash
# Install Supabase CLI if you haven't already
npm install -g supabase

# Login to Supabase
supabase login

# Set the secret
supabase secrets set EDGE_OPENAI_API_KEY=your-openai-api-key-here --project-ref ixuncdnqgctstxquioum
```

### 3. Verify Setup

After setting up the API key:

1. The Edge Function will log a warning if the key is missing (check Supabase logs)
2. Try uploading an audio file - it should transcribe successfully
3. Check Edge Function logs in Supabase Dashboard to see transcription progress

## How It Works

1. **User uploads audio file** → Frontend sends file to Edge Function
2. **Edge Function detects audio** → Checks MIME type for `audio/*`
3. **Transcription happens** → Sends audio to OpenAI Whisper API
4. **Text is extracted** → Whisper returns transcribed text
5. **Text is added to notes** → Appended to the analysis notes with a clear separator
6. **Analysis continues** → AI analyzes the transcribed text along with other content

## Cost Considerations

OpenAI Whisper API pricing (as of 2024):
- **$0.006 per minute** of audio transcribed
- Example: 60-minute audio file = ~$0.36
- Very cost-effective for most use cases

## Supported Audio Formats

Whisper supports:
- MP3
- MP4
- M4A
- WAV
- WebM
- OGG
- FLAC
- And more

## File Size Limits

- Maximum file size: 100 MB (as defined in `MAX_AUDIO_SIZE_MB`)
- Maximum transcription timeout: 5 minutes (300 seconds)
- For longer files, consider splitting them

## Troubleshooting

### Error: "EDGE_OPENAI_API_KEY is not configured"

**Solution**: Add the API key to Supabase Edge Function secrets (see setup steps above)

### Error: "Whisper API error (400/413)"

**Possible causes**:
- File too large (> 25 MB for free tier, or > 100 MB overall)
- Unsupported audio format
- Corrupted audio file

**Solution**: Check file size and format, try a different audio file

### Error: "Request timeout after 300000ms"

**Possible causes**:
- Very large audio file taking too long to transcribe
- Network issues

**Solution**: 
- Wait for transcription to complete (may take several minutes for very long files)
- Consider splitting long audio files into smaller chunks

### Transcription returns empty text

**Possible causes**:
- Silent audio file
- Audio quality too poor for Whisper to understand
- Non-speech audio (music only, no spoken words)

**Solution**: Ensure the audio file contains clear speech

## Testing

To test audio transcription:

1. Record or get a short audio file (1-2 minutes) with clear speech
2. Upload it via the Analysis page
3. Check Edge Function logs in Supabase Dashboard:
   - Look for `[Whisper] Transcribing audio file...`
   - Look for `[Whisper] Transcription successful`
   - Look for `[Audio] Added X transcription(s) to notes`
4. Verify transcribed text appears in the analysis results

## Logs to Monitor

In Supabase Edge Function logs, look for:
- `[Whisper] Transcribing audio file: <filename>`
- `[Whisper] Transcription successful (X characters)`
- `[Audio] Transcription complete for <filename>`
- `[Audio] Added X transcription(s) to notes`

## Next Steps

After setup:
1. Test with a short audio file first
2. Monitor costs in OpenAI dashboard
3. Adjust timeout if needed for your use case
4. Consider adding progress indicators for long transcriptions

## Notes

- Transcription happens **before** the AI analysis
- Transcribed text is added to the notes automatically
- Multiple audio files will all be transcribed and combined
- The transcription section is clearly marked in the notes with separators

