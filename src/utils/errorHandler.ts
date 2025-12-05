/**
 * Network and API error handling utilities
 * Provides consistent error messages and handling across the app
 */

export interface AppError {
  message: string
  code?: string
  statusCode?: number
  originalError?: unknown
}

/**
 * Extract user-friendly error message from various error types
 */
export function getErrorMessage(error: unknown): string {
  // Handle Error objects
  if (error instanceof Error) {
    return error.message
  }

  // Handle string errors
  if (typeof error === 'string') {
    return error
  }

  // Handle API response errors
  if (error && typeof error === 'object') {
    const err = error as any

    // Check for common error message fields
    if (err.message) {
      return err.message
    }
    if (err.error) {
      return typeof err.error === 'string' ? err.error : err.error.message || 'An error occurred'
    }
    if (err.msg) {
      return err.msg
    }

    // Check for Supabase errors
    if (err.code && err.message) {
      return err.message
    }

    // Check for network errors
    if (err.statusText) {
      return err.statusText
    }
  }

  // Default fallback
  return 'An unexpected error occurred. Please try again.'
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: unknown): boolean {
  if (error instanceof Error) {
    return (
      error.message.includes('network') ||
      error.message.includes('fetch') ||
      error.message.includes('NetworkError') ||
      error.message.includes('Failed to fetch')
    )
  }
  return false
}

/**
 * Check if error is an authentication error
 */
export function isAuthError(error: unknown): boolean {
  if (error && typeof error === 'object') {
    const err = error as any
    return (
      err.statusCode === 401 ||
      err.code === 'PGRST301' ||
      err.message?.includes('JWT') ||
      err.message?.includes('authentication') ||
      err.message?.includes('unauthorized')
    )
  }
  return false
}

/**
 * Get user-friendly error message based on error type
 */
export function getUserFriendlyError(error: unknown): string {
  if (isNetworkError(error)) {
    return 'Network connection error. Please check your internet connection and try again.'
  }

  if (isAuthError(error)) {
    return 'Your session has expired. Please sign in again.'
  }

  const message = getErrorMessage(error)

  // Map common technical errors to user-friendly messages
  const errorMappings: Record<string, string> = {
    'PGRST116': 'Item not found',
    'PGRST301': 'Authentication required. Please sign in again.',
    '23505': 'This item already exists',
    '23503': 'Invalid reference',
    'timeout': 'Request timed out. Please try again.',
    'ECONNREFUSED': 'Unable to connect to server. Please try again later.',
  }

  // Check for mapped errors
  if (error && typeof error === 'object') {
    const err = error as any
    if (err.code && errorMappings[err.code]) {
      return errorMappings[err.code]
    }
  }

  return message
}

/**
 * Create a standardized error object
 */
export function createAppError(error: unknown, context?: string): AppError {
  const message = getUserFriendlyError(error)
  
  const appError: AppError = {
    message,
    originalError: error,
  }

  // Extract additional error info
  if (error && typeof error === 'object') {
    const err = error as any
    if (err.code) appError.code = err.code
    if (err.statusCode) appError.statusCode = err.statusCode
  }

  // Add context if provided
  if (context) {
    appError.message = `${context}: ${appError.message}`
  }

  return appError
}

/**
 * Handle error with logging and user notification
 * Returns the user-friendly error message
 */
export function handleError(error: unknown, context?: string): string {
  const appError = createAppError(error, context)
  
  // Log error in development
  if (import.meta.env.DEV) {
    console.error(`[ErrorHandler] ${context || 'Error'}:`, {
      message: appError.message,
      code: appError.code,
      statusCode: appError.statusCode,
      originalError: appError.originalError,
    })
  }

  // In production, you could send to error tracking service here
  // Example: Sentry.captureException(error, { tags: { context } })

  return appError.message
}

