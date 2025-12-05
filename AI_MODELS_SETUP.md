# AI Models Setup Guide

This document outlines all AI models used in ClarifyIt and where to configure them.

## Required API Keys

### 1. Google Gemini API (Direct)
- **Purpose**: Study Toolkit (analysis), Free tier chat, Study Coach, Misc features
- **Provider**: Google AI Studio (direct API)
- **Where to get**: https://aistudio.google.com/apikey
- **Set in**:
  - Supabase Secret: `EDGE_GEMINI_API_KEY`
  - `.env.local`: `VITE_GEMINI_API_KEY`

### 2. OpenRouter API
- **Purpose**: Math solving, Paid tier chat, Premium features
- **Provider**: OpenRouter (aggregates multiple AI providers)
- **Where to get**: https://openrouter.ai/keys
- **Set in**:
  - Supabase Secret: `EDGE_OPENROUTER_API_KEY`
  - `.env.local`: `VITE_OPENROUTER_API_KEY`

---

## Model Configuration by Feature & Tier

### 1. Study Toolkit (Analysis Mode)

| Tier | Model | Provider | API Endpoint | Cost (per 1M tokens) |
|------|-------|----------|--------------|---------------------|
| **Free** | `gemini-2.5-flash` | Google Gemini (direct) | `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent` | $0.05 in / $0.15 out |
| **Pro** | `gemini-2.5-pro` | Google Gemini (direct) | `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent` | $0.125 in / $0.375 out |
| **Premium** | `gemini-2.5-pro` | Google Gemini (direct) | `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent` | $0.125 in / $0.375 out |

**Why Gemini?**: Excellent for document analysis, OCR, large context (up to 2M tokens), stable JSON output.

---

### 2. Math Explain & Solve

| Tier | Model | Provider | API Endpoint | Cost (per 1M tokens) |
|------|-------|----------|--------------|---------------------|
| **Free** | `deepseek/deepseek-math-7b` | OpenRouter | `https://openrouter.ai/api/v1/chat/completions` | ~$0.06 combined |
| **Pro** | `qwen/qwen-2.5-math-72b-instruct` | OpenRouter | `https://openrouter.ai/api/v1/chat/completions` | ~$0.60 combined |
| **Premium** | `qwen/qwen-2.5-math-72b-instruct` (default) or `anthropic/claude-3.5-sonnet` (complex) | OpenRouter | `https://openrouter.ai/api/v1/chat/completions` | ~$0.60 (Qwen) / ~$3.00 (Claude) |

**Why OpenRouter?**: Specialized math models (Qwen Math, DeepSeek Math) are optimized for mathematical reasoning and problem-solving.

---

### 3. Specialist Chat

| Tier | Model | Provider | API Endpoint | Cost (per 1M tokens) |
|------|-------|----------|--------------|---------------------|
| **Free** | `gemini-2.5-flash` | Google Gemini (direct) | `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent` | $0.05 in / $0.15 out |
| **Pro** | `openai/gpt-4o-mini` | OpenRouter | `https://openrouter.ai/api/v1/chat/completions` | ~$0.30 combined |
| **Premium** | `openai/gpt-4o-mini` (default) or `anthropic/claude-3.5-haiku` | OpenRouter | `https://openrouter.ai/api/v1/chat/completions` | ~$0.30 (GPT-4o Mini) / ~$0.80 (Claude Haiku) |

**Why this mix?**: Gemini Flash is cheap and fast for free tier. GPT-4o Mini offers better conversational quality for paid users at reasonable cost.

**Special case**: Math projects always use Qwen Math 72B via OpenRouter for visual diagrams.

---

### 4. Study Coach / Misc Features

| Tier | Model | Provider | API Endpoint | Cost (per 1M tokens) |
|------|-------|----------|--------------|---------------------|
| **All Tiers** | `gemini-2.5-flash` | Google Gemini (direct) | `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent` | $0.05 in / $0.15 out |

**Why Gemini Flash?**: Simple tasks (study schedules, quizzes) don't need advanced models. Flash is fast, cheap, and reliable.

---

## Model Routing Logic

### Smart Router Implementation
The Edge Function (`supabase/functions/analyze/index.ts`) implements smart routing:

1. **Analysis mode**: Always routes to Gemini (direct API)
   - Free → `gemini-2.5-flash`
   - Pro/Premium → `gemini-2.5-pro`

2. **Math mode**: Always routes to OpenRouter
   - Free → `deepseek/deepseek-math-7b`
   - Pro/Premium → `qwen/qwen-2.5-math-72b-instruct`

3. **Specialist Chat** (frontend service):
   - Free → Gemini Flash (direct)
   - Pro/Premium → GPT-4o Mini (OpenRouter)
   - Math projects → Qwen Math 72B (OpenRouter)

---

## File Locations

### Backend (Edge Function)
- **File**: `supabase/functions/analyze/index.ts`
- **Functions**:
  - `invokeGeminiDirect()` - Calls Gemini API directly
  - `invokeOpenRouterModel()` - Calls OpenRouter API
  - `invokeModel()` - Smart router (selects provider + model)
  - `determineModel()` - Returns model config based on tier + mode

### Frontend Services
- **Specialist Chat**: `src/services/specialist.service.ts`
  - Routes: Gemini (free) / OpenRouter (paid)
- **Study Coach**: `src/services/coach.service.ts`
  - Always: Gemini Flash (direct)
- **Math Service**: `src/services/math.service.ts`
  - Uses Edge Function (handles routing automatically)
- **Analyst Service**: `src/services/analyst.service.ts`
  - Not used directly (AnalysisPage calls Edge Function)

---

## Environment Variables Required

### Supabase Secrets (Edge Functions)
```bash
EDGE_GEMINI_API_KEY=your-gemini-api-key
EDGE_OPENROUTER_API_KEY=your-openrouter-api-key
```

### Frontend (.env.local)
```bash
VITE_GEMINI_API_KEY=your-gemini-api-key
VITE_OPENROUTER_API_KEY=your-openrouter-api-key
```

---

## Cost Summary (40K users, 12K paid)

| Feature | Tier | Model | Monthly Cost |
|---------|------|-------|--------------|
| Study Toolkit | Free (20K users) | Gemini 2.5 Flash | ~$40 |
| Study Toolkit | Paid (18K users) | Gemini 2.5 Pro | ~$320 |
| Math Solve | Free (20K users) | DeepSeek Math 7B | ~$5 |
| Math Solve | Paid (18K users) | Qwen Math 72B | ~$260 |
| Specialist Chat | Free (20K users) | Gemini 2.5 Flash | ~$30 |
| Specialist Chat | Paid (18K users) | GPT-4o Mini | ~$100 |
| Misc | All tiers | Gemini 2.5 Flash | ~$5 |
| **Total** | | | **~$760/month** |

**Note**: These are estimates based on projected usage. Actual costs may vary.

---

## Model IDs Reference

### Gemini (Direct API)
- `gemini-2.5-flash` - Fast, cheap, good for simple tasks
- `gemini-2.5-pro` - Better quality, larger context (2M tokens)

### OpenRouter Models
- `deepseek/deepseek-math-7b` - Free math solver
- `qwen/qwen-2.5-math-72b-instruct` - Premium math solver
- `openai/gpt-4o-mini` - Conversational AI
- `anthropic/claude-3.5-haiku` - Alternative chat model
- `anthropic/claude-3.5-sonnet` - Premium complex problems

**Note**: Verify exact model IDs on https://openrouter.ai/models as they may change.

---

## Setup Checklist

- [ ] Get Google Gemini API key from https://aistudio.google.com/apikey
- [ ] Get OpenRouter API key from https://openrouter.ai/keys
- [ ] Set `EDGE_GEMINI_API_KEY` in Supabase Secrets
- [ ] Set `EDGE_OPENROUTER_API_KEY` in Supabase Secrets
- [ ] Set `VITE_GEMINI_API_KEY` in `.env.local`
- [ ] Set `VITE_OPENROUTER_API_KEY` in `.env.local`
- [ ] Deploy Edge Function (if modified)
- [ ] Test analysis mode (Study Toolkit)
- [ ] Test math mode (Explain & Solve)
- [ ] Test specialist chat (free and paid tiers)

---

## Troubleshooting

### "EDGE_GEMINI_API_KEY is not configured"
- Solution: Set the secret in Supabase → Project Settings → Edge Functions → Secrets

### "EDGE_OPENROUTER_API_KEY is not configured"
- Solution: Set the secret in Supabase → Project Settings → Edge Functions → Secrets

### "Model not found" error
- Solution: Verify model IDs are correct (especially for OpenRouter models which may change)

### Analysis mode not working
- Check: Gemini API key is set correctly
- Check: Model name is correct (`gemini-2.5-flash` or `gemini-2.5-pro`)

### Math mode not working
- Check: OpenRouter API key is set correctly
- Check: Model ID matches OpenRouter's current naming (`qwen/qwen-2.5-math-72b-instruct`)

---

## Last Updated
- Date: January 2025
- Status: ✅ Implemented with hybrid routing (Gemini + OpenRouter)


