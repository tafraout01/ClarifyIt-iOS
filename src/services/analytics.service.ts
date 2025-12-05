import { Capacitor } from '@capacitor/core'
import { supabase } from '../lib/supabase'
import { debugError } from '../utils/debug'

export type AnalyticsProperties = Record<string, any>

const ANALYTICS_TABLE = 'analytics_events'

/**
 * Tracks an analytics event by inserting it into the Supabase table
 */
export async function trackEvent(
  eventName: string,
  properties: AnalyticsProperties = {}
): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser()

    const payload = {
      event_name: eventName,
      user_id: user?.id ?? null,
      platform: Capacitor.getPlatform?.() ?? 'web',
      properties,
    }

    const { error } = await supabase.from(ANALYTICS_TABLE).insert(payload)

    if (error) {
      debugError('[Analytics] Failed to insert event', { eventName, error })
    }
  } catch (error) {
    debugError('[Analytics] Unexpected error tracking event', { eventName, error })
  }
}
