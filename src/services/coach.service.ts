import type { StudyPlanItem } from '../context/AppState'
import { debugWarn } from '../utils/debug'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'
const MODEL_NAME = 'openai/gpt-4o-mini' // TEST MODE: OpenRouter model (Gemini disabled)

type RawPlanItem = {
  icon?: string
  task: string
  day: string
}

export async function generateStudySchedule(projectTitles: string[]): Promise<StudyPlanItem[]> {
  if (!projectTitles.length) {
    return samplePlan()
  }

  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY
  if (!apiKey) {
    debugWarn('[Coach] Missing VITE_OPENROUTER_API_KEY, returning sample plan.')
    return samplePlan(projectTitles)
  }

  try {
    const prompt = `You are ClarifyIt's study coach. Create a JSON object with a "schedule" array containing exactly 3 entries based on these project titles: ${projectTitles.join(', ')}. Each entry must contain "icon" (material symbols name), "task" (concise instruction), and "day" (friendly label like "Today · 4:00 PM"). Return ONLY valid JSON, no markdown.`
    
    const response = await fetch(
      OPENROUTER_API_URL,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'ClarifyIt',
        },
        body: JSON.stringify({
          model: MODEL_NAME,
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
    const text = data.choices?.[0]?.message?.content?.trim() || ''
    if (!text) return samplePlan(projectTitles)

    // Extract JSON from markdown if present
    let jsonText = text
    const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (codeBlockMatch) {
      jsonText = codeBlockMatch[1].trim()
    }

    const parsed = JSON.parse(jsonText) as { schedule?: RawPlanItem[] }
    const schedule = parsed.schedule || []
    
    return schedule
      .filter((item) => item && item.task && item.day)
      .map((item) => ({
        id: crypto.randomUUID(),
        icon: item.icon || 'school',
        task: item.task,
        day: item.day,
      }))
  } catch (error) {
    debugWarn('[Coach] Failed to generate study schedule, using fallback.', error)
    return samplePlan(projectTitles)
  }
}

function samplePlan(projectTitles: string[] = []): StudyPlanItem[] {
  const defaultTitles = projectTitles.length ? projectTitles : ['Biology - Cell Division', 'Calculus HW']
  return [
    {
      id: crypto.randomUUID(),
      icon: 'task_alt',
      task: `Review key points from ${defaultTitles[0]}`,
      day: 'Today · 4:00 PM',
    },
    {
      id: crypto.randomUUID(),
      icon: 'quiz',
      task: `Complete quiz for ${defaultTitles[1] || 'latest project'}`,
      day: 'Tomorrow · 9:00 AM',
    },
    {
      id: crypto.randomUUID(),
      icon: 'local_library',
      task: 'Schedule a 25-minute review session',
      day: 'Tomorrow · 7:30 PM',
    },
  ]
}
