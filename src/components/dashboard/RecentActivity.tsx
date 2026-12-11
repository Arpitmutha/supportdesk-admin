import { ActivityFeed } from '../activity/ActivityFeed'
import { Card } from '../ui/Card'
import type { Activity } from '../../types'

export function RecentActivity({ activities, limit = 8 }: { activities: Activity[]; limit?: number }) {
  return (
    <Card title="Recent activity" description="Latest changes across all tickets" className="flex flex-col">
      <ActivityFeed activities={activities} limit={limit} />
    </Card>
  )
}
