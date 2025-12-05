import type { CurrentMathSolution } from '../context/AppState'
import { debugWarn } from '../utils/debug'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'

// Models based on tier (TEST MODE: all tiers use OpenRouter)
const SPECIALIST_MODEL_PAID = 'openai/gpt-4o-mini' // OpenRouter
const MATH_MODEL = 'qwen/qwen-2.5-math-72b-instruct' // OpenRouter

export type SpecialistMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
  isAIGenerated?: boolean
  visualExplanation?: string // SVG XML string for geometry/graph diagrams
}

export type SpecialistResponse = {
  text: string
  isAIGenerated: boolean
  visualExplanation?: string // SVG XML string for geometry/graph diagrams
}

export async function askSpecialist(
  summary: string,
  keyPoints: string[],
  history: SpecialistMessage[],
  question: string,
  language: string = 'English',
  mathSolution?: CurrentMathSolution['result'] | null, // Optional math solution context
  userTier: 'free' | 'pro_monthly' | 'pro_annual' | 'premium_monthly' | 'premium_annual' = 'free', // User tier (not used in TEST MODE - all tiers use OpenRouter)
): Promise<SpecialistResponse> {
  // Suppress unused parameter warning - userTier kept for API compatibility
  void userTier
  const isMathProject = !!mathSolution
  
  // TEST MODE: Use OpenRouter for all tiers (Gemini disabled)
  let openRouterApiKey: string | null = null
  openRouterApiKey = import.meta.env.VITE_OPENROUTER_API_KEY
  if (!openRouterApiKey) {
    return { text: fallbackResponse(question, language), isAIGenerated: false }
  }
  
  // Math projects always use OpenRouter with Qwen Math
  if (isMathProject) {
    if (!openRouterApiKey) {
      return { text: fallbackResponse(question, language), isAIGenerated: false }
    }
  }

  // Build context instructions
  let instructions = `You are ClarifyIt's Specialist assistant. Answer questions about the study material provided below. 
Answer in ${language}.

PRIMARY SOURCE MATERIAL:
Summary:
${summary || 'No summary available'}

Key Points:
${keyPoints.length ? keyPoints.join('\n') : 'No key points available'}`

  // Add math solution context if this is a math project
  if (isMathProject && mathSolution) {
    instructions += `\n\nMATH PROBLEM CONTEXT:
Original Problem: ${mathSolution.recognizedProblem}
Final Answer: ${mathSolution.finalAnswer}
Key Concepts: ${mathSolution.keyConcepts.join(', ')}

Solution Steps:
${mathSolution.solutionSteps.map((step, idx) => `${idx + 1}. ${step.stepTitle}: ${step.explanation}`).join('\n')}`
  }

  instructions += `\n\nINSTRUCTIONS:
1. First, try to answer using ONLY the summary and key points above.${isMathProject ? ' For math problems, use the math solution context when relevant.' : ''}
2. If the question cannot be fully answered from the source material, you may provide additional context or related information to help the user, but you MUST indicate this by starting your response with "[AI-GENERATED CONTENT] " when you provide information beyond the source material.
3. Always be helpful and educational, but be transparent about when you're going beyond the provided material.
4. ALL responses must be in ${language}.`

  // Add visual diagram instructions for math projects
  if (isMathProject) {
    instructions += `

VISUAL EXPLANATION (SVG GENERATION) - For Math/Geometry Questions:
If the question involves geometry, graphs, or visual concepts, generate an SVG XML string for visualExplanation:
- Use viewBox="0 0 400 300" or appropriate dimensions
- Stroke color: #6A3FF4 (purple, matches app theme)
- Fill: none for shapes, or #E6F0FF for light backgrounds
- Include labels, measurements, and annotations using <text> elements
- Make diagrams clear and educational
- For coordinate geometry, draw axes and plot points
- For geometry problems, draw shapes with labeled sides and angles
- Return empty string "" if no visual diagram is needed

CRITICAL: Return ONLY valid JSON with this structure:
{
  "text": "Your answer text here",
  "visualExplanation": "SVG XML string or empty string"
}`

    // Use JSON mode for math projects
    const messages = [
      { role: 'user' as const, content: instructions + `\n\nQuestion: ${question}` },
      ...history.filter((m) => m.role === 'user').slice(-5).map((message) => ({
        role: message.role,
        content: message.text,
      })),
    ]

    try {
      // Math projects always use OpenRouter with Qwen Math
      const response = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openRouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'ClarifyIt',
        },
        body: JSON.stringify({
          model: MATH_MODEL,
          messages,
          response_format: { type: 'json_object' },
        }),
      })

      if (!response.ok) {
        throw new Error(`OpenRouter API error: ${response.status}`)
      }

      const data = await response.json()
      const responseText = data.choices?.[0]?.message?.content?.trim() || '{}'
      let parsed: { text: string; visualExplanation?: string }
      
      try {
        parsed = JSON.parse(responseText)
      } catch (parseError) {
        // Fallback if response is not JSON
        debugWarn('[Specialist] Failed to parse JSON response, using raw text', parseError)
        parsed = { text: responseText, visualExplanation: '' }
      }

      const answer = parsed.text || fallbackResponse(question, language)
      const isAIGenerated = answer.startsWith('[AI-GENERATED CONTENT]')
      return {
        text: isAIGenerated ? answer.replace(/^\[AI-GENERATED CONTENT\]\s*/, '') : answer,
        isAIGenerated,
        visualExplanation: parsed.visualExplanation || '',
      }
    } catch (error) {
      debugWarn('[Specialist] Math mode failed, falling back to text-only', error)
      // Fallback to regular mode if structured output fails
    }
  }

  // Regular text-only mode for non-math projects
  const messages = [
    { role: 'user' as const, content: instructions + `\n\nQuestion: ${question}` },
    ...history.filter((m) => m.role === 'user').slice(-5).map((message) => ({
      role: message.role,
      content: message.text,
    })),
  ]

  try {
    // TEST MODE: Use OpenRouter for all tiers (Gemini disabled)
    const modelToUse = isMathProject ? MATH_MODEL : SPECIALIST_MODEL_PAID
    const response = await fetch(
      OPENROUTER_API_URL,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openRouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'ClarifyIt',
        },
        body: JSON.stringify({
          model: modelToUse,
          messages,
        }),
      }
    )

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status}`)
    }

    const data = await response.json()
    const answer = data.choices?.[0]?.message?.content?.trim() || fallbackResponse(question, language)
    const isAIGenerated = answer.startsWith('[AI-GENERATED CONTENT]')
    return {
      text: isAIGenerated ? answer.replace(/^\[AI-GENERATED CONTENT\]\s*/, '') : answer,
      isAIGenerated,
      visualExplanation: undefined,
    }
  } catch (error) {
    debugWarn('[Specialist] failed to answer question', error)
    return { text: fallbackResponse(question, language), isAIGenerated: false }
  }
}

function fallbackResponse(question: string, language: string = 'English'): string {
  const responses: Record<string, string> = {
    English: `I'm not sure how to answer "${question}" with the information I have.`,
    Spanish: `No estoy seguro de cómo responder "${question}" con la información que tengo.`,
    Arabic: `لست متأكدًا من كيفية الإجابة على "${question}" بالمعلومات المتوفرة لدي.`,
    French: `Je ne suis pas sûr de comment répondre à "${question}" avec les informations dont je dispose.`,
  }
  return responses[language] || responses.English
}
