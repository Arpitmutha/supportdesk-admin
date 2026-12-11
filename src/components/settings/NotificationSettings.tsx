import { BellRing } from 'lucide-react'
import { NOTIFICATION_LABELS } from '../../lib/notifications'
import { NOTIFICATION_KINDS } from '../../store/preferences'
import { usePreferences } from '../../store/usePreferences'
import { Card } from '../ui/Card'
import { Switch } from '../ui/Switch'

export function NotificationSettings() {
  const { prefs, setNotification } = usePreferences()
  return (
    <Card title="Notification preferences" description="Choose which ticket events appear in the notifications menu (bell icon in the top bar)">
      <div className="mb-2 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800">
        <BellRing className="mt-px size-4 shrink-0" />
        <p>These are <strong>in-app notifications only</strong>, shown inside this browser. SupportDesk does not send emails, text messages or push notifications in this demo.</p>
      </div>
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
