export const EXTERNAL_FOLDERS: Array<{
  name: string
  url: string
  type: 'category' | 'course'
  category?: string
  code?: string
}> = [
  // Deployers can add static fallback Google Drive folders here,
  // or manage them dynamically via /admin/drives and /admin/files
]
