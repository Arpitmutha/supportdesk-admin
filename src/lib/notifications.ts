import type { NotificationKind, NotificationPrefs } from '../store/preferences'
import type { Activity, ActivityType } from '../types'

/** Which activity types raise which in-app notification. Nothing here sends email or push messages. */
export const NOTIFICATION_SOURCES: Record<NotificationKind, ActivityType[]> = {
  assignment: ['ticket_assigned'],
  priority: ['priority_changed'],
  resolution: ['ticket_resolved', 'ticket_closed'],
}

export const NOTIFICATION_LABELS: Record<NotificationKind, { title: string; description: string }> = {
  assignment: { title: 'Ticket assignments', description: 'A ticket is assigned, reassigned or unassigned.' },
  priority: { title: 'Priority changes', description: 'A ticket’s priority is raised or lowered.' },
  resolution: { title: 'Ticket resolutions', description: 'A ticket is resolved or closed.' },
}

export function notificationKind(type: ActivityType): NotificationKind | null {
  for (const [kind, types] of Object.entries(NOTIFICATION_SOURCES) as [NotificationKind, ActivityType[]][]) {
    if (types.includes(type)) return kind
  }
  return null
}

/** Activities that count as notifications under the current preferences, newest first. */
export function notificationsFor(activities: Activity[], prefs: NotificationPrefs): Activity[] {
  return activities
    .filter((a) => {
      const kind = notificationKind(a.type)
      return kind !== null && prefs[kind]
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const unreadCount = (items: Activity[], readAt: string) => items.filter((a) => a.createdAt > readAt).length
