import { NOTIFICATION_LABELS } from '../../lib/notifications'
import { NOTIFICATION_KINDS } from '../../store/preferences'
import { usePreferences } from '../../store/usePreferences'
import { Card } from '../ui/Card'
import { Switch } from '../ui/Switch'

export function NotificationSettings() {
  const { prefs, setNotification } = usePreferences()
  return (
    <Card title="Notification preferences" description="Choose which ticket events appear in the notifications menu (bell icon in the top bar)">
      <p className="mb-1 text-xs leading-relaxed text-slate-500">In-app only: notifications appear inside this browser. No emails, text messages or push notifications are sent.</p>
      <div className="divide-y divide-slate-100">
        {NOTIFICATION_KINDS.map((kind) => (
          <Switch
            key={kind}
            id={`notify-${kind}`}
            checked={prefs.notifications[kind]}
            onChange={(on) => setNotification(kind, on)}
            label={NOTIFICATION_LABELS[kind].title}
            description={NOTIFICATION_LABELS[kind].description}
          />
        ))}
      </div>
    </Card>
  )
}
