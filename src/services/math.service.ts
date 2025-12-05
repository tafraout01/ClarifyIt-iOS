const FUNCTIONS_URL = import.meta.env.VITE_SUPABASE_FUNCTIONS_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
import { debugError, debugWarn } from '../utils/debug'

export type MathSolutionStep = {
  stepTitle: string
  calculation?: string
  explanation: string
}

export type PracticeProblem = {
  problem: string
  answer: string
}

export type MathSolution = {
  recognizedProblem: string
  finalAnswer: string
  visualExplanation?: string // SVG XML string for geometry/graph diagrams
  solutionSteps: MathSolutionStep[]
  keyConcepts: string[]
  practiceProblems: PracticeProblem[]
}

export type AnimalAdventure = {
  animalName: string
  animalDescription: string
  problem: string
  options: string[]
  correctAnswer: string
  stepByStepSolution: string
}

export type GradePracticeQuestion = {
  id: string
  question: string
  options: string[]
  correctAnswer: string
  explanation: string
  gradeLevel: string
}

export type GradePracticeQuiz = {
  questions: GradePracticeQuestion[]
  gradeLevel: string
}

// Math service uses Edge Function which handles model routing
// No direct API key needed here

export async function solveMathProblem(
  problem: string, 
  files: File[], 
  language: string = 'English',
  userTier: 'free' | 'pro_monthly' | 'pro_annual' | 'premium_monthly' | 'premium_annual' = 'free' // User tier for Smart Router
): Promise<MathSolution> {
  const formData = new FormData()
  formData.append('mode', 'math')
  formData.append('notes', problem)
  formData.append('language', language)
  formData.append('userTier', userTier) // Pass user tier for Smart Router
  files.forEach((file) => formData.append('files', file, file.name))

  const response = await fetch(`${FUNCTIONS_URL}/analyze`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: formData,
  })

  if (!response.ok) {
    return {
      recognizedProblem: problem || 'Could not interpret problem.',
      finalAnswer: 'INSUFFICIENT',
      visualExplanation: '',
      solutionSteps: [
        {
          stepTitle: 'Review the problem statement',
          explanation: 'Try providing additional details or re-uploading a clearer photo or text.',
        },
      ],
      keyConcepts: [],
      practiceProblems: [],
    }
  }

  const payload = await response.json()
  const rawText: string | undefined =
    payload?.candidates?.[0]?.content?.parts?.[0]?.text ||
    payload?.candidates?.[0]?.output ||
    payload?.outputText

  if (!rawText) {
    return {
      recognizedProblem: problem || 'Could not interpret problem.',
      finalAnswer: 'INSUFFICIENT',
      visualExplanation: '',
      solutionSteps: [],
      keyConcepts: [],
      practiceProblems: [],
    }
  }

  // Extract JSON from markdown code blocks if present
  let jsonText = rawText.trim()
  const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (codeBlockMatch) {
    jsonText = codeBlockMatch[1].trim()
  }

  try {
    const parsed = JSON.parse(jsonText)
    
    // Ensure finalAnswer is always a string (handle objects/arrays that might be returned)
    let finalAnswerStr = parsed.finalAnswer ?? 'INSUFFICIENT'
    if (typeof finalAnswerStr !== 'string') {
      // If it's an object or array, convert to readable string format
      if (typeof finalAnswerStr === 'object') {
        // Format object nicely (e.g., {sin45: "...", cos45: "..."} -> "sin(45°) = ...\ncos(45°) = ...")
        if (Array.isArray(finalAnswerStr)) {
          finalAnswerStr = finalAnswerStr.join(', ')
        } else {
          const entries = Object.entries(finalAnswerStr)
          finalAnswerStr = entries.map(([key, value]) => `${key} = ${value}`).join('\n')
        }
      } else {
        finalAnswerStr = String(finalAnswerStr)
      }
    }
    
    // Validate and sanitize SVG content to prevent NaN errors
    let visualExplanationStr = parsed.visualExplanation ?? ''
    if (typeof visualExplanationStr !== 'string') {
      visualExplanationStr = ''
    } else {
      // Remove any NaN values from SVG (they cause CoreGraphics errors on iOS)
      visualExplanationStr = visualExplanationStr.replace(/NaN/g, '0')
      // Ensure it's valid SVG before using
      if (visualExplanationStr.trim() && !visualExplanationStr.trim().startsWith('<svg')) {
        visualExplanationStr = ''
      }
    }
    
    return {
      recognizedProblem: parsed.recognizedProblem ?? problem ?? '',
      finalAnswer: finalAnswerStr,
      visualExplanation: visualExplanationStr,
      solutionSteps: Array.isArray(parsed.solutionSteps) ? parsed.solutionSteps : [],
      keyConcepts: Array.isArray(parsed.keyConcepts) ? parsed.keyConcepts : [],
      practiceProblems: Array.isArray(parsed.practiceProblems) ? parsed.practiceProblems : [],
    }
  } catch (error) {
    debugError('[Math] Unable to parse tutor response', error, jsonText)
    return {
      recognizedProblem: problem || 'Could not interpret problem.',
      finalAnswer: 'INSUFFICIENT',
      visualExplanation: '',
      solutionSteps: [],
      keyConcepts: [],
      practiceProblems: [],
    }
  }
}

export async function generateAnimalAdventure(gradeLevel: string): Promise<AnimalAdventure> {
  // TEST MODE: Using OpenRouter (Gemini disabled)
  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY
  if (!apiKey) return fallbackAdventure(gradeLevel)

  try {
    const prompt = `You are ClarifyIt's practice coach. Produce a JSON object {"animalName": "...", "animalDescription": "...", "problem": "...", "options": ["..."], "correctAnswer": "...", "stepByStepSolution": "..."} for a fun ${gradeLevel} math challenge. Base it on grade-appropriate arithmetic. Keep the story short and ensure the correct answer is one of the options. Return ONLY valid JSON, no markdown.`

    const response = await fetch(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'ClarifyIt',
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            { role: 'user', content: prompt }
          ],
          response_format: { type: 'json_object' },
        }),
      }
    )

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status}`)
    }

    const data = await response.json()
    const raw = data.choices?.[0]?.message?.content?.trim() || '{}'
    const parsed = JSON.parse(raw || '{}') as Partial<AnimalAdventure>

    return {
      animalName: parsed.animalName || 'Benny the Bear',
      animalDescription: parsed.animalDescription || 'A cheerful bear who loves solving puzzles.',
      problem: parsed.problem || 'If Benny has 3 berries and finds 2 more, how many does he have?',
      options: parsed.options?.length ? parsed.options : ['4', '5', '6', '7'],
      correctAnswer: parsed.correctAnswer || '5',
      stepByStepSolution:
        parsed.stepByStepSolution || 'Add the berries: 3 + 2 = 5. Benny now has five berries.',
    }
  } catch (error) {
    debugWarn('[MathAdventure] failed to generate adventure', error)
    return fallbackAdventure(gradeLevel)
  }
}

function fallbackAdventure(gradeLevel: string): AnimalAdventure {
  return {
    animalName: 'Sparky the Fox',
    animalDescription: `A clever fox preparing for ${gradeLevel} math games.`,
    problem: 'Sparky has 4 apples and picks 3 more. How many apples does Sparky have?',
    options: ['6', '7', '8', '9'],
    correctAnswer: '7',
    stepByStepSolution: 'Add the apples: 4 + 3 = 7.',
  }
}

export async function generateGradePracticeQuiz(
  gradeLevel: string,
  language: string = 'English'
): Promise<GradePracticeQuiz> {
  // TEST MODE: Using OpenRouter (Gemini disabled)
  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY
  if (!apiKey) return fallbackGradeQuiz(gradeLevel, language)

  try {
    const prompt = `You are ClarifyIt's practice coach. Generate exactly 5 ${gradeLevel} math questions in JSON format. 
ALL content must be in ${language}.

Return a JSON object with a "questions" array containing exactly 5 items with this structure:
{
  "questions": [
    {
      "question": "string (grade-appropriate math problem in ${language})",
      "options": ["option1 in ${language}", "option2 in ${language}", "option3 in ${language}", "option4 in ${language}"],
      "correctAnswer": "string (must match one of the options exactly)",
      "explanation": "string (step-by-step explanation in ${language} appropriate for ${gradeLevel} students)"
    }
  ]
}

Requirements:
- Generate exactly 5 questions
- Each question must have exactly 4 multiple-choice options
- Correct answer must exactly match one of the options
- Explanations must be clear, step-by-step, and appropriate for ${gradeLevel} students
- Questions should cover different math topics appropriate for ${gradeLevel}
- ALL questions, options, and explanations must be in ${language}
- Return ONLY valid JSON, no markdown, no code blocks`

    const response = await fetch(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'ClarifyIt',
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            { role: 'user', content: prompt }
          ],
          response_format: { type: 'json_object' },
        }),
      }
    )

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status}`)
    }

    const data = await response.json()
    const raw = data.choices?.[0]?.message?.content?.trim() || '{}'
    
    // Extract JSON from markdown if present
    let jsonText = raw
    const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (codeBlockMatch) {
      jsonText = codeBlockMatch[1].trim()
    }
    
    const parsed = JSON.parse(jsonText || '{}') as {
      questions?: Array<{
        question: string
        options: string[]
        correctAnswer: string
        explanation: string
      }>
    }
    
    const questionsArray = parsed.questions || []

    const questions: GradePracticeQuestion[] = questionsArray.slice(0, 5).map((q, index) => ({
      id: `q-${index + 1}`,
      question: q.question || `Question ${index + 1}`,
      options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ['A', 'B', 'C', 'D'],
      correctAnswer: q.correctAnswer || q.options?.[0] || 'A',
      explanation: q.explanation || 'Review the problem and try again.',
      gradeLevel,
    }))

    // Ensure we have exactly 5 questions
    while (questions.length < 5) {
      questions.push({
        id: `q-${questions.length + 1}`,
        question: `Sample ${gradeLevel} math question ${questions.length + 1}?`,
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctAnswer: 'Option A',
        explanation: `This is a sample explanation for ${gradeLevel}.`,
        gradeLevel,
      })
    }

    return {
      questions: questions.slice(0, 5),
      gradeLevel,
    }
  } catch (error) {
    console.warn('[GradePractice] failed to generate quiz', error)
    return fallbackGradeQuiz(gradeLevel, language)
  }
}

function fallbackGradeQuiz(gradeLevel: string, _language: string = 'English'): GradePracticeQuiz {
  // For fallback, we'll use English as the default since these are simple math problems
  // The actual AI-generated content will respect the language parameter
  // Note: _language parameter is kept for API consistency but not used in fallback
  return {
    questions: [
      {
        id: 'q-1',
        question: `Sample ${gradeLevel} question 1: What is 2 + 2?`,
        options: ['3', '4', '5', '6'],
        correctAnswer: '4',
        explanation: 'Add 2 and 2: 2 + 2 = 4',
        gradeLevel,
      },
      {
        id: 'q-2',
        question: `Sample ${gradeLevel} question 2: What is 5 - 3?`,
        options: ['1', '2', '3', '4'],
        correctAnswer: '2',
        explanation: 'Subtract 3 from 5: 5 - 3 = 2',
        gradeLevel,
      },
      {
        id: 'q-3',
        question: `Sample ${gradeLevel} question 3: What is 3 × 2?`,
        options: ['4', '5', '6', '7'],
        correctAnswer: '6',
        explanation: 'Multiply 3 by 2: 3 × 2 = 6',
        gradeLevel,
      },
      {
        id: 'q-4',
        question: `Sample ${gradeLevel} question 4: What is 8 ÷ 2?`,
        options: ['3', '4', '5', '6'],
        correctAnswer: '4',
        explanation: 'Divide 8 by 2: 8 ÷ 2 = 4',
        gradeLevel,
      },
      {
        id: 'q-5',
        question: `Sample ${gradeLevel} question 5: What is 1 + 1?`,
        options: ['1', '2', '3', '4'],
        correctAnswer: '2',
        explanation: 'Add 1 and 1: 1 + 1 = 2',
        gradeLevel,
      },
    ],
    gradeLevel,
  }
}
