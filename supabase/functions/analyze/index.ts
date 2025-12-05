import { Buffer } from 'node:buffer'
// Use unpdf - designed for serverless/edge environments (Deno-compatible)
import { extractText as unpdfExtractText, getDocumentProxy } from 'npm:unpdf'
import * as XLSX from 'npm:xlsx'

// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

declare const Deno: {
  env: { get(key: string): string | undefined }
  serve: (handler: (req: Request) => Response | Promise<Response>) => void
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' }

type ToolkitRequest = {
  mode?: 'analysis' | 'math'
  notes: string
  flashcardCount: number
  quizCount: number
  quizDifficulty: string
  language: string
}

type OpenRouterPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } }

type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } }

// Hybrid Model Configuration: Gemini Direct + OpenRouter
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models'

type ModelProvider = 'gemini' | 'openrouter'

type ModelConfig = {
  provider: ModelProvider
  model: string
  fallback?: string
  needsVisual?: boolean // Whether this problem needs visual explanation
}

// Smart Router: Determine model based on user tier and task complexity
type UserTier = 'free' | 'pro_monthly' | 'pro_annual' | 'premium_monthly' | 'premium_annual'

/**
 * Detect if a math problem requires visual explanation (geometry, graphs, etc.)
 * Simple algebra problems don't need expensive visual models
 */
function needsVisualExplanation(problem: string, hasImages: boolean): boolean {
  // If there's an image, likely needs visual explanation
  if (hasImages) return true
  
  const problemLower = problem.toLowerCase()
  
  // Keywords that indicate visual/geometric problems
  const visualKeywords = [
    // Geometry
    'triangle', 'circle', 'rectangle', 'square', 'polygon', 'angle', 'perimeter', 'area', 'volume',
    'diameter', 'radius', 'circumference', 'hypotenuse', 'pythagorean', 'similar', 'congruent',
    'parallel', 'perpendicular', 'diagonal', 'vertex', 'vertices', 'sides', 'edges',
    // Graphs and coordinates
    'graph', 'plot', 'coordinate', 'axis', 'axes', 'x-axis', 'y-axis', 'point', 'line',
    'slope', 'intercept', 'parabola', 'curve', 'function graph', 'cartesian',
    // Visual concepts
    'diagram', 'figure', 'shape', 'draw', 'sketch', 'visual', 'geometric',
    // Trigonometry (often needs diagrams)
    'sin', 'cos', 'tan', 'trigonometry', 'trigonometric', 'sine', 'cosine', 'tangent'
  ]
  
  // Check if problem contains visual keywords
  const hasVisualKeywords = visualKeywords.some(keyword => problemLower.includes(keyword))
  
  // Simple algebra patterns (don't need visuals)
  const simpleAlgebraPatterns = [
    /^solve\s+(for\s+)?[a-z]\s*[=<>]/, // "Solve for x = ..."
    /^find\s+[a-z]\s+if/, // "Find x if ..."
    /^what\s+is\s+[a-z]\s+if/, // "What is x if ..."
    /^calculate\s+[a-z]/, // "Calculate x ..."
    /^simplify/, // "Simplify ..."
    /^factor/, // "Factor ..."
    /^expand/, // "Expand ..."
    /^evaluate/, // "Evaluate ..."
  ]
  
  const isSimpleAlgebra = simpleAlgebraPatterns.some(pattern => pattern.test(problemLower.trim()))
  
  // If it's clearly simple algebra without visual keywords, no visual needed
  if (isSimpleAlgebra && !hasVisualKeywords) {
    return false
  }
  
  // Default to needing visual if it has visual keywords or is ambiguous
  return hasVisualKeywords
}

function determineModel(
  userTier: UserTier,
  mode: 'analysis' | 'math',
  hasImages: boolean,
  problemText?: string
): ModelConfig {
  const isFree = userTier === 'free'
  const isPremium = userTier.startsWith('premium')
  
  if (mode === 'analysis') {
    // TEST MODE: Using OpenRouter instead of Gemini
    if (isFree) {
      return { provider: 'openrouter', model: 'openai/gpt-4o-mini' }
    } else {
      return { provider: 'openrouter', model: 'openai/gpt-4o-mini' }
    }
  } else {
    // Math: Smart routing based on problem complexity
    const needsVisual = problemText ? needsVisualExplanation(problemText, hasImages) : hasImages
    
    // TEST MODE: Using OpenRouter instead of Gemini for simple algebra
    if (!needsVisual) {
      console.log(`[TEST MODE] Simple algebra using OpenRouter (Gemini disabled)`)
      if (isFree) {
        return { provider: 'openrouter', model: 'openai/gpt-4o-mini', needsVisual: false }
      } else {
        return { provider: 'openrouter', model: 'openai/gpt-4o-mini', needsVisual: false }
      }
    }
    
    // Complex problems with visuals: Use GPT-4o Mini (cheap and works well for geometry)
    console.log(`[Smart Router] Visual/geometry problem detected, using GPT-4o Mini`)
    // Use GPT-4o Mini for all tiers - it's cheap ($0.15/$0.60 per 1M tokens) and handles geometry well
    return { provider: 'openrouter', model: 'openai/gpt-4o-mini', needsVisual: true }
  }
}

function getOpenRouterApiKey(): string {
  const apiKey = Deno.env.get('EDGE_OPENROUTER_API_KEY')
  if (!apiKey) {
    throw new Error('EDGE_OPENROUTER_API_KEY is not configured.')
  }
  return apiKey
}

function getGeminiApiKey(): string {
  const apiKey = Deno.env.get('EDGE_GEMINI_API_KEY')
  if (!apiKey) {
    throw new Error('EDGE_GEMINI_API_KEY is not configured.')
  }
  return apiKey
}

function getOpenAIApiKey(): string | undefined {
  return Deno.env.get('EDGE_OPENAI_API_KEY')
}

function getGroqApiKey(): string | undefined {
  return Deno.env.get('EDGE_GROQ_API_KEY')
}

function requireEnv(key: string): string {
  const value = Deno.env.get(key)
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`)
  }
  return value
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number = 60000): Promise<Response> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    return response
  } catch (error) {
    clearTimeout(timeoutId)
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Request timeout after ${timeoutMs}ms`)
    }
    throw error
  }
}

async function extractTextFromPDF(buffer: ArrayBuffer): Promise<string> {
  console.log(`[PDF] Attempting to parse PDF (${buffer.byteLength} bytes)`)
  
  // Use unpdf (designed for serverless/edge environments, Deno-compatible)
  try {
    console.log(`[PDF] Using unpdf (serverless PDF.js)...`)
    const pdfBytes = new Uint8Array(buffer)
    const pdf = await getDocumentProxy(pdfBytes)
    const { totalPages, text } = await unpdfExtractText(pdf, { mergePages: true })
    const trimmed = text?.trim() ?? ''
    
    if (trimmed.length > 0) {
      console.log(`[PDF] unpdf successful: ${trimmed.length} chars from ${totalPages} page(s)`)
      return trimmed
    } else {
      console.log(`[PDF] unpdf extracted no text (likely a scanned PDF)`)
      return ''
    }
  } catch (error: any) {
    const errorMessage = error?.message || String(error)
    console.error(`[PDF] unpdf extraction error:`, errorMessage)
    
    // Provide specific error messages for common issues
    if (errorMessage.includes('password') || errorMessage.includes('encrypted')) {
      throw new Error('PDF is password-protected. Please remove password protection before uploading.')
    }
    
    if (errorMessage.includes('corrupt') || errorMessage.includes('invalid')) {
      throw new Error('PDF file appears to be corrupted or invalid. Please try re-saving the PDF.')
    }
    
    // Generic error - don't throw, just return empty so user sees helpful message
    console.warn(`[PDF] unpdf failed, returning empty:`, errorMessage)
    return ''
  }
}

/**
 * Attempt OCR on scanned PDF using vision model
 * Note: Most vision models don't support PDFs directly, so this may not work
 * but we'll try it as a fallback for scanned PDFs
 */
async function extractTextFromScannedPDF(
  pdfBuffer: ArrayBuffer,
  filename: string
): Promise<string> {
  const openRouterApiKey = Deno.env.get('EDGE_OPENROUTER_API_KEY')
  if (!openRouterApiKey) {
    throw new Error('EDGE_OPENROUTER_API_KEY required for OCR of scanned PDFs')
  }

  try {
    // Convert PDF to base64 data URL
    const base64Pdf = toBase64(pdfBuffer)
    const dataUrl = `data:application/pdf;base64,${base64Pdf}`

    console.log(`[OCR] Attempting OCR for scanned PDF: ${filename}`)

    // Try using GPT-4o-mini vision (may not support PDFs, but worth trying)
    const response = await fetchWithTimeout(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openRouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://clarifyit.app',
          'X-Title': 'ClarifyIt Analysis',
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: 'Extract ALL text from this PDF document. Return only the extracted text, preserving the original structure, formatting, and line breaks. Do not add any commentary or explanations.',
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: dataUrl,
                  },
                },
              ],
            },
          ],
          max_tokens: 4096,
        }),
      },
      120000 // 2 minutes timeout for OCR
    )

    if (!response.ok) {
      const errorText = await response.text()
      // If the API doesn't support PDFs, we'll get an error here
      throw new Error(`OCR API error (${response.status}): ${errorText}`)
    }

    const result = await response.json()
    const extractedText = result.choices?.[0]?.message?.content?.trim() ?? ''

    if (!extractedText) {
      throw new Error('OCR API returned empty text')
    }

    console.log(`[OCR] Successfully extracted text from scanned PDF: ${filename} (${extractedText.length} characters)`)
    return extractedText
  } catch (error) {
    console.error(`[OCR] Failed to extract text from scanned PDF ${filename}:`, error)
    const errorMsg = (error as Error).message
    
    // Check if error is about PDF format not being supported
    if (errorMsg.includes('Invalid image URL') || errorMsg.includes('data URL') || errorMsg.includes('application/pdf')) {
      throw new Error('PDF format not supported for OCR. Vision models only accept image formats (PNG, JPEG). Please convert your PDF pages to images (PNG/JPG) before uploading for OCR.')
    }
    
    throw error
  }
}

function extractTextFromCSV(buffer: ArrayBuffer): string {
  const decoder = new TextDecoder('utf-8', { fatal: false })
  return decoder.decode(new Uint8Array(buffer)).trim()
}

function extractTextFromSpreadsheet(buffer: ArrayBuffer): string {
  const workbook = XLSX.read(buffer, { type: 'array' })
  const sheetTexts = workbook.SheetNames.map((sheetName) => {
    const sheet = workbook.Sheets[sheetName]
    const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false })
    return `Sheet: ${sheetName}\n${csv}`
  })
  return sheetTexts.join('\n\n')
}

function summarizeExtractedText(label: string, text: string, limit = 15000): { header: string; content: string } {
  const trimmed = text.trim()
  if (!trimmed) {
    return { header: `--- ${label} ---`, content: '[No readable text found]' }
  }
  if (trimmed.length <= limit) {
    return { header: `--- ${label} (${trimmed.length} chars) ---`, content: trimmed }
  }
  return {
    header: `--- ${label} (${limit} of ${trimmed.length} chars) ---`,
    content: `${trimmed.slice(0, limit)}\n...[truncated]`,
  }
}

/**
 * Transcribe audio file using Groq Whisper V3 Turbo (preferred) or OpenAI Whisper API (fallback)
 * @param audioBuffer - Audio file as ArrayBuffer
 * @param filename - Original filename (for format detection)
 * @param mimeType - MIME type of the audio file
 * @returns Transcribed text
 */
async function transcribeAudioWithWhisper(
  audioBuffer: ArrayBuffer,
  filename: string,
  mimeType: string
): Promise<string> {
  // Try Groq first (cheaper), fallback to OpenAI if needed
  const groqApiKey = getGroqApiKey()
  const openAIApiKey = getOpenAIApiKey()
  
  if (!groqApiKey && !openAIApiKey) {
    throw new Error('EDGE_GROQ_API_KEY or EDGE_OPENAI_API_KEY must be configured for audio transcription.')
  }

  const useGroq = !!groqApiKey
  const apiKey = groqApiKey || openAIApiKey!
  const endpoint = useGroq 
    ? 'https://api.groq.com/openai/v1/audio/transcriptions'
    : 'https://api.openai.com/v1/audio/transcriptions'
  const model = useGroq 
    ? 'whisper-large-v3-turbo'
    : 'whisper-1'

  console.log(`[Whisper] Transcribing audio file using ${useGroq ? 'Groq' : 'OpenAI'}: ${filename} (${mimeType})`)
  
  try {
    // Convert ArrayBuffer to Blob for FormData
    const audioBlob = new Blob([audioBuffer], { type: mimeType })
    
    // Create FormData for Whisper API (Groq uses OpenAI-compatible format)
    const formData = new FormData()
    formData.append('file', audioBlob, filename)
    formData.append('model', model)
    // Note: Not specifying language - Whisper will auto-detect
    // This ensures we support any language in the audio
    
    // Call Whisper API with longer timeout for large audio files (5 minutes)
    const response = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          // Don't set Content-Type - let browser set it with boundary for FormData
        },
        body: formData,
      },
      300000 // 5 minutes timeout for audio transcription
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[Whisper] API error (${response.status}):`, errorText)
      throw new Error(`Whisper API error (${response.status}): ${errorText}`)
    }

    const result = await response.json()
    const transcribedText = result.text || ''
    
    if (!transcribedText) {
      throw new Error('Whisper API returned empty transcription')
    }

    console.log(`[Whisper] Transcription successful using ${useGroq ? 'Groq' : 'OpenAI'} (${transcribedText.length} characters)`)
    return transcribedText
  } catch (error) {
    console.error('[Whisper] Transcription error:', error)
    throw new Error(`Audio transcription failed: ${(error as Error).message}`)
  }
}

function buildAnalystPrompt(payload: ToolkitRequest, attachmentsText: string): string {
  return `You are ClarifyIt's Analyst. Analyze the provided study material and produce a learning toolkit.

CRITICAL: Return ONLY valid JSON. Do NOT wrap your response in markdown code blocks (no \`\`\`json or \`\`\`). Return the raw JSON object directly.

LANGUAGE REQUIREMENT: ALL content must be generated in ${payload.language}. This includes:
- Project name (${payload.language})
- Summary (${payload.language})
- Key points (${payload.language})
- Flashcard terms and definitions (${payload.language})
- Quiz questions (${payload.language})
- Quiz options (${payload.language})
- Step-by-step solutions (${payload.language})

Return a single valid JSON object with this exact schema:
{
  "projectName": "string (3-5 words in ${payload.language})",
  "summary": "3-4 sentences in ${payload.language} summarizing the material",
  "keyPoints": ["five bullet points in ${payload.language}"],
  "flashcards": [
    { "term": "string in ${payload.language}", "definition": "string in ${payload.language}", "source": "string (optional)" }
  ],
  "quiz": {
    "questions": [
      {
        "question": "string in ${payload.language}",
        "options": [
          { "label": "A", "text": "string in ${payload.language}" },
          { "label": "B", "text": "string in ${payload.language}" },
          { "label": "C", "text": "string in ${payload.language}" },
          { "label": "D", "text": "string in ${payload.language}" }
        ],
        "correctAnswer": "A|B|C|D",
        "stepByStepSolution": "Explanation in ${payload.language} why the answer is correct.",
        "source": "string (optional)"
      }
    ]
  }
}

Constraints:
- Project name must be concise (3–5 words) based on the content, written in ${payload.language}.
- Summary must be written in ${payload.language}.
- ALL flashcards (terms, definitions) must be in ${payload.language}.
- ALL quiz questions, options, and explanations must be in ${payload.language}.
- Generate exactly ${payload.flashcardCount} flashcards with clear terms and definitions in ${payload.language}.
- Quiz difficulty: ${payload.quizDifficulty.toUpperCase()}.
- Generate exactly ${payload.quizCount} questions; each must have 4 options and a detailed explanation in ${payload.language}.
- IMPORTANT: If files are attached (PDFs, images, audio), extract ALL text content including handwritten text, OCR text from scanned documents, and transcribed audio. Analyze this extracted content thoroughly.
- Audio files have been automatically transcribed and the transcription text is included in the "Provided notes" section below. Analyze this transcribed content as part of the study material.
- ONLY set summary to "INSUFFICIENT" if the material is completely blank, unreadable, or contains zero usable information. Otherwise, analyze whatever content is available.
- Return valid JSON only - no markdown formatting, no code blocks, just the JSON object.

Provided notes:
${payload.notes || '(no typed notes)'}

Attachments:
${attachmentsText || '• None'}
`
}

function buildTutorPrompt(problem: string, practiceCount: number, language: string = 'English', needsVisual: boolean = false): string {
  const modelName = 'Kimi K2'
  let prompt = `You are a Math Tutor powered by ${modelName}. Provide clear, step-by-step solutions.

LANGUAGE REQUIREMENT: ALL content must be generated in ${language}. This includes:
- Problem restatement (${language})
- All step explanations (${language})
- Key concepts tags (${language})
- Practice problems (${language})

CRITICAL: Return ONLY valid JSON. Do NOT wrap your response in markdown code blocks.`
  
  if (needsVisual) {
    prompt += `

VISUAL EXPLANATION (SVG GENERATION):
This problem involves geometry, graphs, or visual concepts. You MUST:
- Generate an SVG XML string for visualExplanation
- Use viewBox="0 0 400 300" or appropriate dimensions based on the problem
- Stroke color: #6A3FF4 (purple, matches app theme)
- Fill: none for shapes, or #E6F0FF for light backgrounds
- Include labels, measurements, and annotations directly in the SVG using <text> elements
- Make the diagram clear and educational
- For coordinate geometry, draw axes and plot points
- For geometry problems, draw the shapes with labeled sides and angles
`
  } else {
    prompt += `

VISUAL EXPLANATION:
This is a simple algebra problem that does NOT require a visual diagram.
- Return empty string "" for visualExplanation
- Focus on clear algebraic steps and explanations
`
  }
  
  prompt += `

You are an expert math tutor specializing in ${needsVisual ? 'geometry and algebra' : 'algebra'}. Solve this problem systematically in ${language}.

${needsVisual ? `
GEOMETRY PROBLEM-SOLVING PROTOCOL:

STEP 1 - DIAGRAM ANALYSIS (if image provided):
- List ALL labeled measurements, lengths, angles, and variables from the diagram
- Identify all geometric shapes (triangles, circles, rectangles, polygons, etc.)
- Note all right angles (marked with square symbols) and perpendicular relationships
- Identify similar triangles, congruent shapes, parallel lines, or other geometric relationships
- Extract any given relationships or constraints explicitly shown

STEP 2 - PROBLEM IDENTIFICATION:
- Clearly restate what needs to be found or calculated
- Identify which geometric theorem(s) or formula(s) apply:
  * Pythagorean theorem (a² + b² = c² for right triangles)
  * Similar triangles (proportional sides: a/b = c/d)
  * Area formulas (triangle, rectangle, circle, etc.)
  * Angle relationships (complementary, supplementary, vertical angles)
  * Trigonometric ratios (sin, cos, tan) if applicable
  * Circle theorems if applicable

STEP 3 - SET UP EQUATIONS:
- Use the labeled measurements to set up equations
- Apply relevant geometric theorems systematically
- Express relationships algebraically
- Ensure all given constraints are incorporated
- If multiple relationships exist, set up a system of equations

STEP 4 - SOLVE SYSTEMATICALLY:
- Show each algebraic step clearly
- Solve equations step by step
- Show intermediate calculations
- Verify the solution makes geometric sense
- Check that all relationships are satisfied

STEP 5 - VERIFY:
- Substitute the answer back into original relationships
- Ensure all triangle sides satisfy triangle inequality (sum of any two > third)
- Confirm the answer is reasonable for the context (positive lengths, realistic values)
- Check units are consistent
` : `
ALGEBRA PROBLEM-SOLVING PROTOCOL:

STEP 1 - IDENTIFY THE PROBLEM:
- Clearly restate what needs to be found or calculated
- Identify the type of equation (linear, quadratic, system, etc.)
- Note all given values and constraints

STEP 2 - SET UP THE EQUATION:
- Translate the problem into algebraic expressions
- Set up the equation(s) to solve
- Ensure all given information is incorporated

STEP 3 - SOLVE SYSTEMATICALLY:
- Show each algebraic step clearly
- Apply inverse operations step by step
- Show intermediate calculations
- Simplify expressions as you go

STEP 4 - VERIFY:
- Substitute the answer back into the original equation
- Check that the solution satisfies all constraints
- Confirm the answer is reasonable
`}

CRITICAL: Return ONLY valid JSON. Do NOT wrap your response in markdown code blocks.

Return this JSON structure:
{
  "recognizedProblem": "string (detailed restatement with all measurements identified)",
  "finalAnswer": "string (use LaTeX format, e.g., \\\\frac{a}{b} or x = 5)",
  "visualExplanation": "string (SVG XML string if geometry/graph problem, empty string if not applicable)",
  "solutionSteps": [
    { 
      "stepTitle": "string (e.g., 'Identify labeled measurements' or 'Apply Pythagorean theorem')", 
      "calculation": "string (LaTeX format showing the equation setup, e.g., (x+4)^2 + (x-3)^2 = x^2)", 
      "explanation": "string (detailed explanation of this step in ${language})"
    }
  ],
  "keyConcepts": ["string (e.g., 'Pythagorean theorem', 'Similar triangles', 'Right triangle properties')"],
  "practiceProblems": [
    { "problem": "string (similar geometry problem in ${language})", "answer": "string" }
  ]
}

Requirements:
${needsVisual ? `
- visualExplanation: Generate SVG XML string for geometry/graph problems. Use stroke='#6A3FF4', viewBox with appropriate dimensions, include labels and measurements using <text>.
- Restate the problem clearly with ALL measurements identified from the diagram (if provided)
- Break solution into clear steps showing: diagram analysis → theorem identification → equation setup → solving → verification
- If images are attached, explicitly list all measurements and relationships BEFORE solving
- Provide ${practiceCount} practice problems in ${language} with similar geometric concepts
` : `
- visualExplanation: Return empty string "" (no visual needed for simple algebra)
- Restate the problem clearly
- Provide ${practiceCount} practice problems in ${language} with similar algebraic concepts
`}
- Use LaTeX format for math: \\\\frac{a}{b} for fractions, x^2 for exponents, \\\\sqrt{x} for roots, (x+4)^2 for expressions
- Each step should have a clear title, calculation (if applicable), and explanation
- Think through the problem step by step before providing the final answer
- Return valid JSON only - no markdown, no code blocks

Problem:
${problem || '(provided via attachment only)'}
`
  
  return prompt
}

async function invokeGeminiDirect(model: string, contents: GeminiPart[], timeoutMs: number = 60000, responseSchema?: any) {
  const apiKey = getGeminiApiKey()
  
  console.log(`[Gemini Direct] Calling model: ${model}`)
  console.log(`[Gemini Direct] Parts count: ${contents.length}`)
  if (responseSchema) {
    console.log(`[Gemini Direct] Using structured output`)
  }
  
  try {
    // Convert GeminiPart[] to Gemini API format
    const parts = contents.map(part => {
      if ('text' in part) {
        return { text: part.text }
      } else {
        return {
          inlineData: {
            mimeType: part.inlineData.mimeType,
            data: part.inlineData.data
          }
        }
      }
    })
    
    const requestBody: any = {
      contents: [{
        role: 'user',
        parts: parts
      }]
    }
    
    // Add structured output for Gemini
    if (responseSchema) {
      requestBody.generationConfig = {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
      }
    }
    
    // Make request to Gemini API
    const modelName = model.replace('gemini-', '') // Remove prefix if present
    const response = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      },
      timeoutMs
    )
    
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Gemini API error (${response.status}): ${errorText}`)
    }
    
    const data = await response.json()
    console.log(`[Gemini Direct] Success - response received`)
    
    // Extract text from Gemini response
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    
    // Convert to format expected by the rest of the code
    return {
      candidates: [{
        content: {
          parts: [{ text }]
        }
      }],
      text,
      response: data
    }
  } catch (error) {
    console.error(`[Gemini Direct] Error:`, error)
    const errorMessage = (error as Error).message || String(error)
    throw new Error(`Gemini API error: ${errorMessage}`)
  }
}

async function invokeOpenRouterModel(model: string, contents: OpenRouterPart[], timeoutMs: number = 60000, responseSchema?: any) {
  const apiKey = getOpenRouterApiKey()
  
  console.log(`[OpenRouter] Calling model: ${model}`)
  console.log(`[OpenRouter] Parts count: ${contents.length}`)
  if (responseSchema) {
    console.log(`[OpenRouter] Using JSON mode for structured output`)
  }
  
  try {
    // Convert OpenRouterPart[] to OpenRouter messages format
    const messages: Array<{ role: 'user' | 'assistant' | 'system'; content: Array<{ type: string; text?: string; image_url?: { url: string } }> }> = [
      {
        role: 'user',
        content: contents.map(part => {
          if (part.type === 'text') {
            return { type: 'text', text: part.text }
          } else {
            return {
              type: 'image_url',
              image_url: part.image_url
            }
          }
        })
      }
    ]
    
    // Build request body
    const requestBody: any = {
      model,
      messages,
    }
    
    // Add JSON mode for structured output (OpenRouter supports this)
    if (responseSchema) {
      requestBody.response_format = { type: 'json_object' }
      // Also add instruction to return JSON in the prompt
      if (messages[0]?.content?.[0]?.type === 'text') {
        messages[0].content[0].text = messages[0].content[0].text + '\n\nIMPORTANT: You must return ONLY valid JSON. Do not include any markdown formatting, code blocks, or additional text outside the JSON object.'
      }
    }
    
    // Make request to OpenRouter
    const response = await fetchWithTimeout(
      OPENROUTER_API_URL,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://clarifyit.app', // Optional: identifies your app
          'X-Title': 'ClarifyIt', // Optional: app name
        },
        body: JSON.stringify(requestBody),
      },
      timeoutMs
    )
    
    if (!response.ok) {
      const errorText = await response.text()
      let errorMessage = `OpenRouter API error (${response.status}): ${errorText}`
      
      // Check if error is about invalid image format (likely a PDF was sent)
      if (errorText.includes('Invalid image URL') || errorText.includes('application/pdf') || errorText.includes('BadRequest')) {
        errorMessage = 'One or more files are in PDF format. PDFs cannot be processed by vision models. Please convert PDF pages to images (PNG/JPG) before uploading. Vision models only accept image formats (PNG, JPEG).'
      }
      
      throw new Error(errorMessage)
    }
    
    const data = await response.json()
    console.log(`[OpenRouter] Success - response received`)
    
    // Extract text from OpenRouter response
    const text = data.choices?.[0]?.message?.content || ''
    
    // Convert to format expected by the rest of the code
    return {
      candidates: [{
        content: {
          parts: [{ text }]
        }
      }],
      text,
      response: data
    }
  } catch (error) {
    console.error(`[OpenRouter] Error:`, error)
    const errorMessage = (error as Error).message || String(error)
    throw new Error(`OpenRouter API error: ${errorMessage}`)
  }
}

async function invokeModel(
  mode: 'analysis' | 'math',
  contents: OpenRouterPart[] | GeminiPart[],
  userTier: UserTier,
  responseSchema?: any,
  explicitConfig?: ModelConfig
): Promise<any> {
  // Math mode gets longer timeout (2 min) for complex geometry problems
  // Analysis mode uses shorter timeout (1 min) for faster document processing
  const timeout = mode === 'math' ? 120000 : 60000
  
  // Determine model configuration
  // If explicit config provided, use it; otherwise determine based on content
  const modelConfig = explicitConfig || determineModel(
    userTier, 
    mode, 
    contents.some(p => ('image_url' in p) || ('inlineData' in p)),
    undefined // No problem text available here, will use hasImages only
  )
  
  console.log(`[Smart Router] Using ${modelConfig.provider}: ${modelConfig.model} for ${mode} mode (user tier: ${userTier})`)
  
  try {
    if (modelConfig.provider === 'gemini') {
      // Convert OpenRouterPart[] to GeminiPart[] if needed
      const geminiParts: GeminiPart[] = contents.map(part => {
        if ('text' in part && 'type' in part) {
          // OpenRouter format
          return { text: part.text }
        } else if ('inlineData' in part) {
          // Already Gemini format
          return part
        } else if ('image_url' in part) {
          // Convert OpenRouter image_url to Gemini inlineData
          const dataUrl = part.image_url.url
          const [mimeType, base64Data] = dataUrl.includes(',') 
            ? dataUrl.split(',') 
            : ['image/jpeg', dataUrl]
          return {
            inlineData: {
              mimeType: mimeType.split(';')[0],
              data: base64Data
            }
          }
        } else {
          return { text: (part as any).text || '' }
        }
      })
      return await invokeGeminiDirect(modelConfig.model, geminiParts, timeout, responseSchema)
    } else {
      // OpenRouter
      const openRouterParts: OpenRouterPart[] = contents.map(part => {
        if ('text' in part && !('type' in part)) {
          // Gemini format
          return { type: 'text' as const, text: part.text }
        } else if ('inlineData' in part) {
          // Convert Gemini inlineData to OpenRouter image_url
          return {
            type: 'image_url' as const,
            image_url: {
              url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`
            }
          }
        } else {
          // Already OpenRouter format
          return part as OpenRouterPart
        }
      })
      return await invokeOpenRouterModel(modelConfig.model, openRouterParts, timeout, responseSchema)
    }
  } catch (error) {
    console.error(`[Smart Router] Error with ${modelConfig.provider}:`, error)
    // Try fallback if available
    if (modelConfig.fallback && modelConfig.provider === 'openrouter') {
      console.log(`[Smart Router] Trying fallback: ${modelConfig.fallback}`)
      const fallbackParts: OpenRouterPart[] = contents.map(part => {
        if ('text' in part && !('type' in part)) {
          return { type: 'text' as const, text: part.text }
        } else if ('inlineData' in part) {
          return {
            type: 'image_url' as const,
            image_url: {
              url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`
            }
          }
        } else {
          return part as OpenRouterPart
        }
      })
      return await invokeOpenRouterModel(modelConfig.fallback, fallbackParts, timeout, responseSchema)
    }
    throw error
  }
}

if (!Deno.env.get('EDGE_OPENROUTER_API_KEY')) {
  console.warn('[AI] EDGE_OPENROUTER_API_KEY is not configured. Math requests will fail until it is set.')
}

if (!Deno.env.get('EDGE_GEMINI_API_KEY')) {
  console.warn('[AI] EDGE_GEMINI_API_KEY is not configured. Analysis requests will fail until it is set.')
}

if (!Deno.env.get('EDGE_GROQ_API_KEY') && !Deno.env.get('EDGE_OPENAI_API_KEY')) {
  console.warn('[AI] EDGE_GROQ_API_KEY or EDGE_OPENAI_API_KEY is not configured. Audio transcription will fail until one is set.')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: CORS_HEADERS })
  }

  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        headers: { ...JSON_HEADERS, ...CORS_HEADERS },
        status: 405,
      })
    }

    const form = await req.formData()
    const mode = (form.get('mode') as string) || 'analysis'
    const userTier = (form.get('userTier') as UserTier) || 'free' // Extract user tier for Smart Router

    const payload: ToolkitRequest = {
      mode: mode === 'math' ? 'math' : 'analysis',
      notes: (form.get('notes') as string) ?? '',
      flashcardCount: Number(form.get('flashcardCount') ?? 5),
      quizCount: Number(form.get('quizCount') ?? 3),
      quizDifficulty: (form.get('quizDifficulty') as string) ?? 'medium',
      language: (form.get('language') as string) ?? 'English',
    }

    const files = form.getAll('files')
    const parts: OpenRouterPart[] = []
    const attachmentLines: string[] = []
    let transcribedAudioTexts: string[] = []
    const extractedDocumentTexts: Array<{ header: string; content: string }> = []

    for (const entry of files) {
      if (entry instanceof File) {
        const buffer = await entry.arrayBuffer()
        const mimeType = entry.type || 'application/octet-stream'
        
        // Check if this is an audio file - transcribe it using Whisper
        if (mimeType.startsWith('audio/')) {
          console.log(`[Audio] Detected audio file: ${entry.name} (${mimeType}, ${buffer.byteLength} bytes)`)
          
          try {
            // Transcribe audio file using OpenAI Whisper API
            const transcribedText = await transcribeAudioWithWhisper(buffer, entry.name, mimeType)
            
            if (transcribedText && transcribedText.trim()) {
              transcribedAudioTexts.push(transcribedText.trim())
              attachmentLines.push(`• ${entry.name} (${mimeType}) - [Audio transcribed successfully]`)
              console.log(`[Audio] Transcription complete for ${entry.name}: ${transcribedText.length} characters`)
            } else {
              attachmentLines.push(`• ${entry.name} (${mimeType}) - [Transcription returned empty text]`)
              console.warn(`[Audio] Empty transcription for ${entry.name}`)
            }
          } catch (error) {
            console.error(`[Audio] Failed to transcribe ${entry.name}:`, error)
            attachmentLines.push(`• ${entry.name} (${mimeType}) - [Transcription failed: ${(error as Error).message}]`)
            // Continue processing other files even if one transcription fails
          }
        } else if (mimeType.startsWith('image/')) {
          // OpenRouter expects images in data URL format
          const base64Data = toBase64(buffer)
          parts.push({
            type: 'image_url',
            image_url: {
              url: `data:${mimeType};base64,${base64Data}`
            }
          })
          attachmentLines.push(`• ${entry.name} (${mimeType})`)
        } else if (mimeType === 'application/pdf' || entry.name.toLowerCase().endsWith('.pdf')) {
          try {
            const extracted = await extractTextFromPDF(buffer)
            
            if (extracted && extracted.length > 0) {
              // Successfully extracted text from PDF
              const section = summarizeExtractedText(`EXTRACTED PDF TEXT: ${entry.name}`, extracted)
              extractedDocumentTexts.push(section)
              attachmentLines.push(`• ${entry.name} (${mimeType}) - [PDF text extracted, ${extracted.length} chars]`)
            } else {
              // No text extracted - likely a scanned PDF
              console.log(`[PDF] No text extracted from ${entry.name}, likely a scanned PDF`)
              attachmentLines.push(`• ${entry.name} (${mimeType}) - [Scanned PDF detected - no text found. Please convert PDF pages to images (PNG/JPG) for OCR analysis.]`)
            }
          } catch (error) {
            console.error(`[PDF] Failed to process ${entry.name}:`, error)
            const errorMsg = (error as Error).message
            
            // Provide user-friendly error messages
            if (errorMsg.includes('password') || errorMsg.includes('encrypted')) {
              attachmentLines.push(`• ${entry.name} (${mimeType}) - [Password-protected PDF. Please remove password protection before uploading.]`)
            } else if (errorMsg.includes('corrupt') || errorMsg.includes('invalid')) {
              attachmentLines.push(`• ${entry.name} (${mimeType}) - [Corrupted or invalid PDF. Please try re-saving the PDF.]`)
            } else {
              attachmentLines.push(`• ${entry.name} (${mimeType}) - [PDF processing failed: ${errorMsg}. If this is a scanned PDF, try converting it to images (PNG/JPG) first.]`)
            }
          }
        } else if (
          mimeType === 'text/csv' ||
          entry.name.toLowerCase().endsWith('.csv')
        ) {
          const text = extractTextFromCSV(buffer)
          const section = summarizeExtractedText(`EXTRACTED CSV DATA: ${entry.name}`, text)
          extractedDocumentTexts.push(section)
          attachmentLines.push(`• ${entry.name} (${mimeType}) - [CSV processed, ${text.length} chars]`)
        } else if (
          mimeType === 'application/vnd.ms-excel' ||
          mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
          entry.name.toLowerCase().endsWith('.xlsx') ||
          entry.name.toLowerCase().endsWith('.xls')
        ) {
          try {
            const text = extractTextFromSpreadsheet(buffer)
            const section = summarizeExtractedText(`EXTRACTED SPREADSHEET DATA: ${entry.name}`, text)
            extractedDocumentTexts.push(section)
            attachmentLines.push(`• ${entry.name} (${mimeType}) - [Spreadsheet parsed, ${text.length} chars]`)
          } catch (error) {
            console.error(`[Spreadsheet] Failed to process ${entry.name}:`, error)
            attachmentLines.push(
              `• ${entry.name} (${mimeType}) - [Spreadsheet parsing failed: ${(error as Error).message}]`
            )
          }
        } else if (
          mimeType.startsWith('text/') ||
          entry.name.toLowerCase().endsWith('.txt') ||
          entry.name.toLowerCase().endsWith('.md')
        ) {
          const text = extractTextFromCSV(buffer)
          const section = summarizeExtractedText(`EXTRACTED TEXT FILE: ${entry.name}`, text)
          extractedDocumentTexts.push(section)
          attachmentLines.push(`• ${entry.name} (${mimeType}) - [Text file processed, ${text.length} chars]`)
        } else {
          attachmentLines.push(`• ${entry.name} (${mimeType}) - [File type not supported yet]`)
        }
      }
    }

    // Add transcribed audio text to the notes
    if (transcribedAudioTexts.length > 0) {
      const audioTranscriptionSection = `\n\n--- TRANSCRIBED AUDIO CONTENT ---\n${transcribedAudioTexts.join('\n\n---\n\n')}\n--- END OF TRANSCRIBED AUDIO ---`
      payload.notes = (payload.notes || '') + audioTranscriptionSection
      console.log(`[Audio] Added ${transcribedAudioTexts.length} transcription(s) to notes (total: ${payload.notes.length} characters)`)
    }

    if (extractedDocumentTexts.length > 0) {
      const documentSection = extractedDocumentTexts
        .map(({ header, content }) => `${header}\n${content}\n--- END ---`)
        .join('\n\n')
      payload.notes = `${payload.notes || ''}\n\n${documentSection}`.trim()
      console.log(
        `[Documents] Added ${extractedDocumentTexts.length} extracted document(s) to notes (total: ${payload.notes.length} characters)`
      )
    }

    if (!payload.notes.trim() && !parts.length) {
      return new Response(
        JSON.stringify({ error: 'Provide notes or upload files before generating a toolkit.' }),
        { headers: { ...JSON_HEADERS, ...CORS_HEADERS }, status: 400 },
      )
    }

    if (payload.mode === 'math') {
      try {
        // Smart Router: Determine model based on user tier and problem complexity
        const hasImages = parts.length > 0
        const modelConfig = determineModel(userTier, 'math', hasImages, payload.notes)
        const needsVisual = modelConfig.needsVisual ?? hasImages
        
        // Define JSON schema for structured output
        const mathSchema = {
          type: 'object',
          properties: {
            recognizedProblem: { type: 'string' },
            finalAnswer: { type: 'string' },
            visualExplanation: {
              type: 'string',
              description: needsVisual 
                ? "SVG XML string for geometry/graphs. Use stroke='#6A3FF4', viewBox with appropriate dimensions."
                : "Empty string for simple algebra problems (no visual needed)."
            },
            solutionSteps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  stepTitle: { type: 'string' },
                  calculation: { type: 'string' },
                  explanation: { type: 'string' }
                },
                required: ['stepTitle', 'explanation']
              }
            },
            keyConcepts: {
              type: 'array',
              items: { type: 'string' }
            },
            practiceProblems: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  problem: { type: 'string' },
                  answer: { type: 'string' }
                },
                required: ['problem', 'answer']
              }
            }
          },
          required: ['recognizedProblem', 'finalAnswer', 'visualExplanation', 'solutionSteps']
        }
        
        // Build prompt (pass needsVisual flag)
        const tutorPrompt = buildTutorPrompt(payload.notes, 3, payload.language, needsVisual)
        
        // Prepare parts for model invocation
        // If using Gemini, we need GeminiPart format; if OpenRouter, use OpenRouterPart format
        let mathParts: OpenRouterPart[] | GeminiPart[]
        if (modelConfig.provider === 'gemini') {
          // Convert to Gemini format
          const geminiImageParts: GeminiPart[] = parts
            .filter(part => part.type === 'image_url')
            .map(part => {
              const dataUrl = part.image_url.url
              const [mimeType, base64Data] = dataUrl.includes(',') 
                ? dataUrl.split(',') 
                : ['image/jpeg', dataUrl]
              return {
                inlineData: {
                  mimeType: mimeType.split(';')[0],
                  data: base64Data
                }
              }
            })
          mathParts = [
            { text: tutorPrompt },
            ...geminiImageParts
          ]
        } else {
          // OpenRouter format
          mathParts = [{ type: 'text', text: tutorPrompt }, ...parts]
        }
        
        // Call model via Smart Router (pass explicit config to avoid re-determining)
        let tutorResponse = await invokeModel('math', mathParts, userTier, mathSchema, modelConfig)
        
        // Extract text from OpenRouter response
        let rawText: string | undefined =
          tutorResponse?.candidates?.[0]?.content?.parts?.[0]?.text ||
          (tutorResponse as any)?.text
        
        if (!rawText) {
          console.error('[Math] No text found in tutor response')
          console.error('[Math] Full response structure:', JSON.stringify(tutorResponse))
          return new Response(JSON.stringify({
            candidates: [{
              content: {
                parts: [{
                  text: JSON.stringify({
                    recognizedProblem: payload.notes || 'Could not interpret problem.',
                    finalAnswer: 'INSUFFICIENT',
                    visualExplanation: '',
                    solutionSteps: [{
                      stepTitle: 'Error',
                      explanation: 'The AI model did not return a valid response. Please check logs for details.',
                    }],
                    keyConcepts: [],
                    practiceProblems: [],
                  })
                }]
              }
            }]
          }), {
            headers: { ...JSON_HEADERS, ...CORS_HEADERS },
            status: 200,
          })
        }
        
        // Parse response (should be JSON due to response_format)
        let parsed: any
        try {
          parsed = JSON.parse(rawText)
        } catch (parseError) {
          console.error('[Math] Failed to parse response as JSON:', parseError)
          // Return as-is if not JSON (shouldn't happen with JSON mode)
          return new Response(JSON.stringify({
            candidates: [{
              content: {
                parts: [{ text: rawText }]
              }
            }]
          }), {
            headers: { ...JSON_HEADERS, ...CORS_HEADERS },
            status: 200,
          })
        }
        
        // Return the response in the format the frontend expects
        return new Response(JSON.stringify({
          candidates: [{
            content: {
              parts: [{
                text: rawText
              }]
            }
          }]
        }), {
          headers: { ...JSON_HEADERS, ...CORS_HEADERS },
          status: 200,
        })
      } catch (error) {
        console.error('[Math] Error in math mode:', error)
        return new Response(JSON.stringify({
          candidates: [{
            content: {
              parts: [{
                  text: JSON.stringify({
                    recognizedProblem: payload.notes || 'Could not interpret problem.',
                    finalAnswer: 'INSUFFICIENT',
                    visualExplanation: '',
                    solutionSteps: [{
                      stepTitle: 'Error',
                      explanation: `Analysis failed: ${(error as Error).message}. Please try again or check logs.`,
                    }],
                    keyConcepts: [],
                    practiceProblems: [],
                  })
              }]
            }
          }]
        }), {
          headers: { ...JSON_HEADERS, ...CORS_HEADERS },
          status: 200,
        })
      }
    }

    // Smart Router: Determine model for analysis based on user tier
    const hasImages = parts.length > 0
    const modelConfig = determineModel(userTier, 'analysis', hasImages, undefined)
    console.log(`[Smart Router] Using ${modelConfig.provider}: ${modelConfig.model} for analysis, user tier: ${userTier}`)
    
    const analystPrompt = buildAnalystPrompt(payload, attachmentLines.join('\n'))
    const analysisParts: OpenRouterPart[] = [{ type: 'text', text: analystPrompt }, ...parts]
    const analystResponse = await invokeModel('analysis', analysisParts, userTier)
    console.log('Analyst response received', JSON.stringify(analystResponse).substring(0, 500))
    
    // Extract text from OpenRouter response
    const rawText: string | undefined =
      analystResponse?.candidates?.[0]?.content?.parts?.[0]?.text ||
      (analystResponse as any)?.text
    
    if (!rawText) {
      console.error('No text found in analyst response', JSON.stringify(analystResponse).substring(0, 1000))
      return new Response(JSON.stringify({
        error: 'No response text from AI model',
        rawResponse: analystResponse
      }), {
        headers: { ...JSON_HEADERS, ...CORS_HEADERS },
        status: 500,
      })
    }
    
    // Return the response in the format the frontend expects
    // Only include transcription for audio files (analysis mode only)
    const transcriptionValue = transcribedAudioTexts.length > 0 
      ? transcribedAudioTexts.join('\n\n---\n\n') 
      : undefined
    
    console.log('[Backend] Transcription texts count:', transcribedAudioTexts.length)
    console.log('[Backend] Transcription texts:', transcribedAudioTexts.length > 0 ? `${transcribedAudioTexts[0].substring(0, 100)}...` : 'none')
    console.log('[Backend] Transcription value length:', transcriptionValue?.length)
    console.log('[Backend] Will include transcription in response:', !!transcriptionValue)
    
    const responsePayload: any = {
      candidates: [{
        content: {
          parts: [{
            text: rawText
          }]
        }
      }]
    }
    
    // Only include transcription field if we have audio transcriptions (for audio files only)
    if (transcribedAudioTexts.length > 0) {
      responsePayload.transcription = transcriptionValue
      console.log('[Backend] ✅ Transcription included in response (audio file transcription)')
    } else {
      console.log('[Backend] ❌ No transcription to include (no audio files or transcription failed)')
      // Don't include transcription field at all if no audio files were processed
    }
    
    console.log('[Backend] Response payload keys:', Object.keys(responsePayload))
    console.log('[Backend] Response has transcription field:', 'transcription' in responsePayload)
    if ('transcription' in responsePayload) {
      console.log('[Backend] Transcription field value type:', typeof responsePayload.transcription)
      console.log('[Backend] Transcription field value length:', responsePayload.transcription?.length)
    }
    
    return new Response(JSON.stringify(responsePayload), {
      headers: { ...JSON_HEADERS, ...CORS_HEADERS },
      status: 200,
    })
  } catch (error) {
    console.error('Function error', error)
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      headers: { ...JSON_HEADERS, ...CORS_HEADERS },
      status: 500,
    })
  }
})
