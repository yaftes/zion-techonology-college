import type { AppData } from '@/types'

const KEY = 'zion_cms_data_v1'

export const storageService = {
  load(): AppData | null {
    try {
      const raw = localStorage.getItem(KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw) as AppData
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.students)) return null
      return parsed
    } catch {
      return null
    }
  },
  save(data: AppData) {
    localStorage.setItem(KEY, JSON.stringify(data))
  },
  clear() {
    localStorage.removeItem(KEY)
  },
  export(): string {
    return JSON.stringify(this.load(), null, 2)
  },
  import(json: string): AppData {
    const parsed = JSON.parse(json) as AppData
    const required = ['students','teachers','admins','departments','programs','courses','enrollments','attendance','examinations','grades','timetables','classrooms','fees','payments','announcements','notifications','settings']
    for (const k of required) {
      if (!(k in parsed)) throw new Error(`Invalid backup: missing ${k}`)
    }
    if (!Array.isArray(parsed.students) || !parsed.settings?.collegeName) throw new Error('Invalid backup file structure')
    // fill in newer keys that old backups won't have
    if (!Array.isArray(parsed.books)) parsed.books = []
    if (!Array.isArray(parsed.borrowRecords)) parsed.borrowRecords = []
    this.save(parsed)
    return parsed
  }
}
