import { supabase } from '../lib/supabase'
import { debugLog, debugError } from '../utils/debug'

// ============================================
// STORAGE SERVICE - Profile Photo Uploads
// ============================================
// Handles file uploads to Supabase Storage.
// Works on Web, iOS, and Android.
// ============================================

const AVATAR_BUCKET = 'avatars'
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp']

/**
 * Uploads a profile photo to Supabase Storage
 * @param userId - The user's ID
 * @param file - The image file to upload
 * @returns The public URL of the uploaded image, or null if upload failed
 */
export async function uploadAvatar(userId: string, file: File): Promise<string | null> {
  try {
    // Validate file
    if (!file) {
      debugError('[Storage] No file provided')
      return null
    }

    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      debugError('[Storage] File too large. Maximum size is 5MB')
      return null
    }

    // Check file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      debugError('[Storage] Invalid file type. Allowed types:', ALLOWED_TYPES)
      return null
    }

    // Get file extension
    const fileExt = file.name.split('.').pop() || 'jpg'
    const fileName = `${userId}/avatar.${fileExt}`

    // Delete old avatar if it exists
    try {
      const { data: existingFiles } = await supabase.storage.from(AVATAR_BUCKET).list(userId)
      if (existingFiles && existingFiles.length > 0) {
        // Delete all files in user's folder
        const filesToDelete = existingFiles.map((f) => `${userId}/${f.name}`)
        await supabase.storage.from(AVATAR_BUCKET).remove(filesToDelete)
      }
    } catch (error) {
      // Ignore errors when deleting (file might not exist)
      debugLog('[Storage] No existing avatar to delete')
    }

    // Upload new avatar
    const { data, error } = await supabase.storage.from(AVATAR_BUCKET).upload(fileName, file, {
      cacheControl: '3600',
      upsert: true,
    })

    if (error) {
      debugError('[Storage] Error uploading avatar:', error)
      return null
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(data.path)

    return publicUrl
  } catch (error) {
    debugError('[Storage] Error in uploadAvatar:', error)
    return null
  }
}

/**
 * Deletes a user's avatar from Supabase Storage
 * @param userId - The user's ID
 * @returns true if deletion was successful, false otherwise
 */
export async function deleteAvatar(userId: string): Promise<boolean> {
  try {
    const { data: files, error: listError } = await supabase.storage.from(AVATAR_BUCKET).list(userId)

    if (listError) {
      debugError('[Storage] Error listing files:', listError)
      return false
    }

    if (!files || files.length === 0) {
      // No files to delete
      return true
    }

    const filesToDelete = files.map((f) => `${userId}/${f.name}`)
    const { error: deleteError } = await supabase.storage.from(AVATAR_BUCKET).remove(filesToDelete)

    if (deleteError) {
      debugError('[Storage] Error deleting avatar:', deleteError)
      return false
    }

    return true
  } catch (error) {
    debugError('[Storage] Error in deleteAvatar:', error)
    return false
  }
}

/**
 * Gets the public URL for a user's avatar
 * @param userId - The user's ID
 * @returns The public URL, or null if avatar doesn't exist
 */
export function getAvatarUrl(userId: string, fileName: string = 'avatar.jpg'): string {
  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(`${userId}/${fileName}`)
  return data.publicUrl
}

