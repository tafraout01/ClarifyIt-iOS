import type { Flashcard, QuizOption, QuizQuestion } from '../context/AppState'
import { debugWarn } from '../utils/debug'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'
const MODEL_NAME = 'moonshot-v1-8k' // Kimi K2 via OpenRouter
const FALLBACK_PROJECT_NAME = 'New Study Project'

export type SummaryResult = {
  projectName: string
  summary: string
  keyPoints: string[]
  flashcards: Flashcard[]
  quiz: QuizQuestion[]
  insufficient: boolean
}

export type AnalysisAttachment = {
  id: string
  name: string
  mimeType: string
  data: string
  size: number
}

function getOpenRouterApiKey(): string | null {
  return import.meta.env.VITE_OPENROUTER_API_KEY || null
}

function buildSchema(flashcardCount: number, quizQuestionCount: number) {
  return {
    type: 'object',
    properties: {
      projectName: { type: 'string' },
      summary: { type: 'string' },
      keyPoints: { type: 'array', items: { type: 'string' } },
      flashcards: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            term: { type: 'string' },
            definition: { type: 'string' },
            source: { type: 'string' },
          },
          required: ['term', 'definition'],
        },
        minItems: flashcardCount,
        maxItems: flashcardCount,
      },
      quiz: {
        type: 'object',
        properties: {
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                question: { type: 'string' },
                options: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      label: { type: 'string' },
                      text: { type: 'string' },
                    },
                    required: ['label', 'text'],
                  },
                  minItems: 4,
                  maxItems: 4,
                },
                correctAnswer: { type: 'string' },
                stepByStepSolution: { type: 'string' },
                source: { type: 'string' },
              },
              required: ['question', 'options', 'correctAnswer', 'stepByStepSolution'],
            },
            minItems: quizQuestionCount,
            maxItems: quizQuestionCount,
          },
        },
        required: ['questions'],
      },
    },
    required: ['projectName', 'summary', 'keyPoints', 'flashcards', 'quiz'],
  } as const
}

export async function analyzeStudyMaterial(params: {
  text: string
  attachments: AnalysisAttachment[]
  flashcardCount: number
  quizQuestionCount: number
  quizDifficulty: string
  language: string
}): Promise<SummaryResult> {
  const { text, attachments, flashcardCount, quizQuestionCount, quizDifficulty, language } = params
  const apiKey = getOpenRouterApiKey()
  if (!apiKey) {
    return fallbackSummary('', flashcardCount, quizQuestionCount)
  }

  const schema = buildSchema(flashcardCount, quizQuestionCount)
  const schemaSnippet = JSON.stringify(schema, null, 2)

  const attachmentInfo = attachments.length
    ? attachments
        .map((file) => `• ${file.name} (${file.mimeType})${file.mimeType.startsWith('audio/') ? ' [audio]' : ''}`)
        .join('\n')
    : '• None'

  const instructions = `You are ClarifyIt's Analyst. Analyze the user's study materials and build a complete learning toolkit.
Return a single JSON object that follows the provided schema below. Use ${language} in your response.
JSON schema:
${schemaSnippet}
Respect these constraints:
- Provide a concise project name (3-5 words).
- The summary must capture the essential ideas in 3-4 sentences.
- Generate exactly ${flashcardCount} flashcards. Each flashcard should contain a term and a definition that helps the user study.
- Generate exactly ${quizQuestionCount} multiple-choice questions with difficulty level ${quizDifficulty.toUpperCase()}.
- Each quiz question must have 4 options, the correct answer, and a step-by-step solution explaining why it is correct.
- If any attachment is an audio file, transcribe it first before generating the toolkit.
- If the materials are insufficient, set the summary to "INSUFFICIENT".
- Return ONLY valid JSON, no markdown, no code blocks.`

  // Build messages with text and images
  const messageContent: Array<{ type: 'text' | 'image_url'; text?: string; image_url?: { url: string } }> = [
    {
      type: 'text',
      text: `${instructions}

Provided notes:
${text || '(no typed notes)'}

Attachments:
${attachmentInfo}`,
    },
  ]

  // Add image attachments (OpenRouter supports base64 images)
  attachments.forEach((attachment) => {
    if (attachment.mimeType.startsWith('image/')) {
      messageContent.push({
        type: 'image_url',
        image_url: {
          url: `data:${attachment.mimeType};base64,${attachment.data}`
        }
      })
    }
  })

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': window.location.origin,
        'X-Title': 'ClarifyIt',
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        messages: [{ role: 'user', content: messageContent }],
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status}`)
    }

    const data = await response.json()
    const raw = data.choices?.[0]?.message?.content?.trim() || ''
    if (!raw) {
      return fallbackSummary(text, flashcardCount, quizQuestionCount)
    }

    const parsed = JSON.parse(raw) as {
      projectName: string
      summary: string
      keyPoints: string[]
      flashcards: Array<{ term: string; definition: string; source?: string }>
      quiz: {
        questions: Array<{
          question: string
          options: Array<{ label: string; text: string }>
          correctAnswer: string
          stepByStepSolution: string
          source?: string
        }>
      }
    }

    const insufficient = parsed.summary.trim().toUpperCase() === 'INSUFFICIENT'

    const flashcards: Flashcard[] = (parsed.flashcards || []).map((card) => ({
      id: crypto.randomUUID(),
      front: card.term,
      back: card.definition,
      source: card.source,
    }))

    const quiz: QuizQuestion[] = (parsed.quiz?.questions || []).map((question) => {
      const options: QuizOption[] = question.options.map((option) => ({
        id: crypto.randomUUID(),
        label: option.label,
        text: option.text,
      }))
      const correct = options.find((option) => option.label === question.correctAnswer)?.id || options[0]?.id
      return {
        id: crypto.randomUUID(),
        question: question.question,
        options,
        correctOptionId: correct,
        explanation: question.stepByStepSolution,
        source: question.source,
      }
    })

    return {
      projectName: parsed.projectName?.trim() || FALLBACK_PROJECT_NAME,
      summary: insufficient ? '' : parsed.summary?.trim() || '',
      keyPoints: insufficient ? [] : parsed.keyPoints?.filter(Boolean) || [],
      flashcards,
      quiz,
      insufficient,
    }
  } catch (error) {
    debugWarn('[Analyst] Failed to analyze study material', error)
    return fallbackSummary(text, flashcardCount, quizQuestionCount)
  }
}

export function chunkText(text: string, maxChars = 1800): string[] {
  const safeText = text.replace(/\s+/g, ' ').trim()
  if (!safeText) return []
  const chunks: string[] = []
  let index = 0
  while (index < safeText.length) {
    const slice = safeText.slice(index, index + maxChars)
    chunks.push(slice)
    index += maxChars
  }
  return chunks
}

function fallbackSummary(text: string, flashcardCount: number, quizQuestionCount: number): SummaryResult {
  const trimmed = text.trim()
  const snippet = trimmed.slice(0, 200)
  const baseFlashcards: Flashcard[] = Array.from({ length: flashcardCount }).map((_, index) => ({
    id: crypto.randomUUID(),
    front: `Flashcard ${index + 1}`,
    back: snippet || 'No content provided to analyze.',
    source: 'Fallback',
  }))
  const baseQuiz: QuizQuestion[] = Array.from({ length: quizQuestionCount }).map((_, index) => {
    const options: QuizOption[] = [
      { id: crypto.randomUUID(), label: 'A', text: 'Not enough data.' },
      { id: crypto.randomUUID(), label: 'B', text: 'Provide more context.' },
      { id: crypto.randomUUID(), label: 'C', text: 'Check your upload.' },
      { id: crypto.randomUUID(), label: 'D', text: 'Try again.' },
    ]
    return {
      id: crypto.randomUUID(),
      question: `Placeholder question ${index + 1}`,
      options,
      correctOptionId: options[0].id,
      explanation: 'Upload additional study material to generate real quizzes.',
      source: 'Fallback',
    }
  })
  return {
    projectName: FALLBACK_PROJECT_NAME,
    summary: snippet ? snippet + (trimmed.length > 200 ? '…' : '') : '',
    keyPoints: snippet ? [snippet] : [],
    flashcards: baseFlashcards,
    quiz: baseQuiz,
    insufficient: true,
  }
}
