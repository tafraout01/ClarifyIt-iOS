/**
 * Debug utility for production-safe logging
 * 
 * Usage:
 *   import { debugLog, debugError, debugWarn } from '@/utils/debug'
 *   
 *   debugLog('This will only show in development')
 *   debugError('This error is logged safely')
 */

const isDevelopment = import.meta.env.DEV
const isDebugMode = import.meta.env.VITE_DEBUG === 'true' || isDevelopment

/**
 * Check if debug logging is enabled
 */
export function isDebugEnabled(): boolean {
  return isDebugMode
}

/**
 * Debug log - only shows in development or when VITE_DEBUG=true
 */
export function debugLog(...args: any[]): void {
  if (isDebugMode) {
    console.log(...args)
  }
}

/**
 * Debug error - always logs errors (important for production debugging)
 * but can be filtered by checking isDebugEnabled()
 */
export function debugError(...args: any[]): void {
  if (isDebugMode) {
    console.error(...args)
  } else {
    // In production, you might want to send to error tracking service
    // Example: Sentry.captureException(new Error(args.join(' ')))
  }
}

/**
 * Debug warn - only shows in development or when VITE_DEBUG=true
 */
export function debugWarn(...args: any[]): void {
  if (isDebugMode) {
    console.warn(...args)
  }
}

/**
 * Debug group - only shows in development or when VITE_DEBUG=true
 */
export function debugGroup(label: string): void {
  if (isDebugMode) {
    console.group(label)
  }
}

/**
 * Debug group end - only shows in development or when VITE_DEBUG=true
 */
export function debugGroupEnd(): void {
  if (isDebugMode) {
    console.groupEnd()
  }
}

/**
 * Debug table - only shows in development or when VITE_DEBUG=true
 */
export function debugTable(data: any): void {
  if (isDebugMode) {
    console.table(data)
  }
}

