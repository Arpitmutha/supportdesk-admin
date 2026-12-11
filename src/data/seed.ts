import type {
  Activity,
  Agent,
  AppData,
  Customer,
  CustomerPlan,
  Ticket,
  TicketCategory,
  TicketChannel,
  TicketPriority,
  TicketMessage,
  TicketStatus,
} from '../types'
import { DEPARTMENTS } from '../lib/constants'

/**
 * Fictional sample data for the demo prototype.
 * All people, companies and email addresses are invented (".example" domains).
 * Timestamps are generated relative to the moment the data is seeded, so the
 * dashboard always looks current after a reset.
 */

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

const customerRows: [name: string, jobTitle: string, company: string, domain: string, location: string, plan: CustomerPlan, joinedDaysAgo: number][] = [
  ['Ananya Rao', 'Head of Operations', 'Lumen Logistics', 'lumenlogistics', 'Mumbai, India', 'Enterprise', 420],
  ['Marcus Bell', 'Data Platform Lead', 'Northgate Analytics', 'northgate', 'Manchester, UK', 'Growth', 310],
  ['Priya Nair', 'IT Director', 'Kestrel Health', 'kestrelhealth', 'Bengaluru, India', 'Enterprise', 540],
  ['Daniel Okafor', 'E-commerce Manager', 'Brightwell Retail', 'brightwell', 'Lagos, Nigeria', 'Growth', 205],
  ['Sofia Martins', 'Founder', 'Cobalt Studio', 'cobaltstudio', 'Lisbon, Portugal', 'Starter', 96],
  ['Rohan Mehta', 'VP Customer Experience', 'Tidewater Finance', 'tidewater', 'Pune, India', 'Enterprise', 610],
  ['Emily Chen', 'Product Operations', 'Orchard Learning', 'orchardlearning', 'Toronto, Canada', 'Growth', 280],
  ['Arjun Kulkarni', 'Owner', 'Vantage Foods', 'vantagefoods', 'Nashik, India', 'Starter', 64],
  ['Hannah Weiss', 'Support Manager', 'Peakline Travel', 'peakline', 'Munich, Germany', 'Growth', 350],
  ['Kabir Singh', 'Systems Administrator', 'Ironleaf Manufacturing', 'ironleaf', 'Ludhiana, India', 'Enterprise', 720],
  ['Laura Gómez', 'Marketing Director', 'Seabright Media', 'seabright', 'Madrid, Spain', 'Starter', 130],
  ['Vikram Desai', 'Operations Lead', 'Quill & Co.', 'quillco', 'Ahmedabad, India', 'Growth', 175],
  ['Olivia Turner', 'Practice Manager', 'Harbor Dental Group', 'harbordental', 'Sydney, Australia', 'Starter', 48],
  ['Meera Iyer', 'CIO', 'Solstice Energy', 'solstice', 'Chennai, India', 'Enterprise', 460],
  ['Thomas Reid', 'CTO', 'Fieldnote Apps', 'fieldnote', 'Dublin, Ireland', 'Growth', 238],
]

const agentRows: [name: string, team: string, availability: Agent['availability'], capacity: number][] = [
  ['Neha Sharma', 'Tier 2 · Technical', 'online', 8],
  ['James Carter', 'Tier 1 · General', 'online', 10],
  ['Aisha Khan', 'Billing & Accounts', 'online', 8],
  ['Rahul Verma', 'Tier 2 · Technical', 'away', 8],
  ['Grace Lee', 'Tier 1 · General', 'online', 10],
  ['Siddharth Joshi', 'Escalations', 'offline', 6],
]

type TicketRow = [
  subject: string,
  description: string,
  customer: number,
  agent: number | null,
  status: TicketStatus,
  priority: TicketPriority,
  category: TicketCategory,
  channel: TicketChannel,
  createdDaysAgo: number,
  resolutionHours: number | null,
  satisfaction: number | null,
]

const ticketRows: TicketRow[] = [
  ['Unable to export monthly reports to CSV', 'Export button spins indefinitely for reports larger than 10k rows.', 0, 0, 'resolved', 'high', 'Technical', 'email', 52, 20, 5],
  ['Invoice shows incorrect tax amount', 'GST on invoice #INV-2291 calculated at 28% instead of 18%.', 5, 2, 'closed', 'medium', 'Billing', 'email', 49, 30, 4],
  ['Request to add SSO for team members', 'We would like to enable SAML single sign-on for 40 users.', 9, 5, 'closed', 'medium', 'Feature Request', 'portal', 46, 70, 4],
  ['Password reset email not received', 'Several users report not receiving reset emails since Monday.', 6, 1, 'resolved', 'high', 'Account', 'chat', 43, 6, 5],
  ['Dashboard loading slowly in the afternoon', 'Load time exceeds 15 seconds between 2–5 PM IST.', 2, 3, 'resolved', 'high', 'Technical', 'phone', 40, 44, 3],
  ['How do I change the account owner?', 'Our previous admin left the company; need to transfer ownership.', 12, 4, 'closed', 'low', 'Account', 'chat', 37, 4, 5],
  ['Duplicate charge on credit card', 'Charged twice for the annual Growth plan renewal.', 3, 2, 'resolved', 'urgent', 'Billing', 'phone', 34, 5, 5],
  ['Webhook deliveries failing with 401', 'All webhook calls to our endpoint return 401 since the key rotation.', 14, 0, 'resolved', 'urgent', 'Technical', 'email', 31, 9, 4],
  ['Mobile app crashes when attaching photos', 'Android 14 devices crash when attaching images above 5 MB.', 7, 3, 'resolved', 'high', 'Technical', 'portal', 28, 330, 2],
  ['Need copy of last quarter invoices', 'Finance team requests PDF copies for Q2 audit.', 13, 2, 'closed', 'low', 'Billing', 'email', 25, 3, 5],
  ['Bulk import skipped 120 contacts', 'CSV import completed but 120 rows were silently skipped.', 1, 0, 'resolved', 'medium', 'Technical', 'email', 22, 26, 4],
  ['Feature request: dark mode for agent console', 'Our night-shift team would appreciate a dark theme.', 10, 5, 'resolved', 'low', 'Feature Request', 'portal', 19, 96, 3],
  ['User locked out after MFA device change', 'Field manager changed phones and cannot complete MFA.', 8, 4, 'resolved', 'high', 'Account', 'phone', 16, 2, 5],
  ['Clarification on Enterprise plan pricing', 'Need per-seat pricing for adding 25 more agents.', 9, 2, 'resolved', 'medium', 'Billing', 'chat', 14, 8, 4],
  ['Scheduled reports sent to wrong timezone', 'Daily summary arrives at 3 AM instead of 9 AM IST.', 0, 3, 'resolved', 'medium', 'Technical', 'email', 12, 30, 4],
  ['API rate limit increase request', 'Integration hitting 429 errors during nightly sync.', 14, 0, 'in_progress', 'high', 'Technical', 'email', 11, null, null],
  ['Search results missing archived tickets', 'Archived tickets no longer appear in global search.', 1, 3, 'resolved', 'medium', 'Technical', 'portal', 10, 40, 4],
  ['Downgrade from Enterprise to Growth', 'Requesting downgrade at the end of the current billing cycle.', 5, 2, 'in_progress', 'medium', 'Billing', 'email', 9, null, null],
  ['Cannot add new agent seats', 'Seat purchase fails with "payment method required" despite card on file.', 3, 2, 'resolved', 'high', 'Billing', 'chat', 8, 7, 5],
  ['Data residency question for EU customers', 'Do you offer EU-hosted data storage for compliance?', 11, 5, 'resolved', 'medium', 'General', 'email', 7, 26, 5],
  ['Email notifications delayed by 2 hours', 'Ticket assignment emails arrive up to 2 hours late.', 2, 0, 'in_progress', 'urgent', 'Technical', 'phone', 6, null, null],
  ['Update billing contact email', 'Please send invoices to accounts@ instead of the founder.', 4, 4, 'resolved', 'low', 'Account', 'chat', 5, 1, 5],
  ['Custom fields not saving on tickets', 'Dropdown custom field values reset after page refresh.', 7, 1, 'in_progress', 'high', 'Technical', 'portal', 4, null, null],
  ['Integration with Slack disconnected', 'Slack notifications stopped after workspace migration.', 12, 1, 'open', 'medium', 'Technical', 'email', 3, null, null],
  ['Refund for unused add-on', 'Purchased the analytics add-on by mistake; requesting refund.', 10, 2, 'resolved', 'medium', 'Billing', 'email', 2.6, 20, 4],
  ['Agent cannot view assigned tickets', 'New agent sees an empty queue despite 6 assigned tickets.', 6, 4, 'in_progress', 'high', 'Account', 'chat', 2, null, null],
  ['Request training session for new hires', 'Looking for a 1-hour onboarding session for 8 new agents.', 13, null, 'open', 'low', 'General', 'portal', 1.4, null, null],
  ['Login page shows certificate warning', 'Some users see an SSL warning on the custom login domain.', 11, 0, 'open', 'urgent', 'Technical', 'phone', 0.8, null, null],
  ['Question about data export limits', 'Is there a cap on the number of tickets per export?', 4, null, 'open', 'low', 'General', 'email', 0.4, null, null],
  ['Satisfaction survey not sent after closure', 'Customers are not receiving CSAT surveys for closed tickets.', 8, 4, 'open', 'medium', 'Technical', 'chat', 0.15, null, null],
]

function slugName(name: string): string {
  return name.toLowerCase().split(' ')[0].normalize('NFD').replace(/[^a-z]/g, '')
}

export function createSeedData(now: number = Date.now()): AppData {
  const iso = (t: number) => new Date(t).toISOString()

  const customers: Customer[] = customerRows.map(([name, jobTitle, company, domain, location, plan, joined], i) => ({
    id: `CUS-${String(i + 1).padStart(3, '0')}`,
    name,
    email: `${slugName(name)}@${domain}.example`,
    // 555-01xx numbers are reserved for fictional use
    phone: i % 4 === 3 ? null : `+1 555 01${String(i).padStart(2, '0')}`,
    jobTitle,
    company,
    location,
    plan,
    createdAt: iso(now - joined * DAY),
  }))

  const agents: Agent[] = agentRows.map(([name, team, availability, capacity], i) => ({
    id: `AGT-${String(i + 1).padStart(2, '0')}`,
    name,
    email: `${slugName(name)}@supportdesk.example`,
    team,
    availability,
    capacity,
  }))

  const tickets: Ticket[] = []
  const activities: Activity[] = []
  const messages: TicketMessage[] = []
  let activitySeq = 1
  let messageSeq = 1
  const addActivity = (a: Omit<Activity, 'id'>) => {
    activities.push({ id: `ACT-${String(activitySeq++).padStart(4, '0')}`, ...a })
  }
  const addMessage = (ticketId: string, kind: TicketMessage['kind'], author: string, body: string, at: number) => {
    messages.push({ id: `MSG-${String(messageSeq++).padStart(4, '0')}`, ticketId, kind, author, body, createdAt: iso(at) })
    addActivity({
      type: kind === 'note' ? 'note_added' : 'reply_added',
      ticketId,
      actor: author,
      message: kind === 'note' ? `added an internal note to ${ticketId}` : `replied on ${ticketId}`,
      createdAt: iso(at),
    })
    return at
  }

  ticketRows.forEach((row, i) => {
    const [subject, description, cIdx, aIdx, status, priority, category, channel, daysAgo, resHours, csat] = row
    const id = `TKT-${1001 + i}`
    const createdAt = now - daysAgo * DAY
    const customer = customers[cIdx]
    const firstName = customer.name.split(' ')[0]
    const agent = aIdx === null ? null : agents[aIdx]
    const resolvedAt = resHours === null ? null : createdAt + resHours * HOUR
    // Closed tickets close one day after resolution (capped at "now").
    const closedAt = status === 'closed' && resolvedAt ? Math.min(resolvedAt + DAY, now) : null

    let updatedAt = createdAt
    const touch = (t: number) => (updatedAt = Math.max(updatedAt, t))
    addActivity({ type: 'ticket_created', ticketId: id, actor: customer.name, message: `created ${id} via ${channel}`, createdAt: iso(createdAt) })

    if (agent) {
      const assignedAt = Math.min(createdAt + 0.4 * HOUR, now)
      touch(assignedAt)
      addActivity({ type: 'ticket_assigned', ticketId: id, actor: 'Auto-routing', message: `assigned ${id} to ${agent.name}`, createdAt: iso(assignedAt) })

      if (status === 'open' && i % 2 === 1) {
        const noteAt = Math.min(assignedAt + 0.5 * HOUR, now - 0.05 * HOUR)
        if (noteAt > assignedAt) touch(addMessage(id, 'note', agent.name, 'Picked this up — reviewing logs before replying to the customer.', noteAt))
      }

      if (status !== 'open') {
        const startedAt = Math.min(createdAt + Math.min(2, (resHours ?? 4) / 2) * HOUR, now)
        touch(startedAt)
        addActivity({ type: 'status_changed', ticketId: id, actor: agent.name, message: `moved ${id} to In Progress`, createdAt: iso(startedAt) })

        let replyAt = startedAt + 0.25 * HOUR
        if (resolvedAt) replyAt = Math.max(startedAt, Math.min(replyAt, resolvedAt - 0.3 * HOUR))
        replyAt = Math.min(replyAt, now)
        touch(addMessage(id, 'reply', agent.name, FIRST_RESPONSE[category](firstName), replyAt))

        if (status === 'in_progress') {
          const noteAt = Math.min(startedAt + 3 * HOUR, now - 0.2 * HOUR)
          if (noteAt > replyAt) {
            touch(addMessage(id, 'note', agent.name, INTERNAL_NOTE[category], noteAt))
            const followUpAt = Math.min(noteAt + 5 * HOUR, now - 0.1 * HOUR)
            if (i % 2 === 0 && followUpAt > noteAt) touch(addMessage(id, 'customer', customer.name, FOLLOW_UP, followUpAt))
          }
        }
      }

      if (resolvedAt) {
        touch(addMessage(id, 'reply', agent.name, RESOLUTION[category], resolvedAt - 0.1 * HOUR))
        addActivity({ type: 'ticket_resolved', ticketId: id, actor: agent.name, message: `resolved ${id}`, createdAt: iso(resolvedAt) })
        touch(resolvedAt)
        if (csat !== null && csat >= 4) touch(addMessage(id, 'customer', customer.name, THANKS[i % THANKS.length], Math.min(resolvedAt + 0.6 * HOUR, now)))
      }
      if (closedAt) {
        touch(closedAt)
        addActivity({ type: 'ticket_closed', ticketId: id, actor: agent.name, message: `closed ${id}`, createdAt: iso(closedAt) })
      }
    }

    tickets.push({
      id,
      subject,
      description,
      customerId: customer.id,
      assigneeId: agent?.id ?? null,
      status,
      priority,
      category,
      channel,
      createdAt: iso(createdAt),
      updatedAt: iso(updatedAt),
      resolvedAt: resolvedAt ? iso(resolvedAt) : null,
      satisfaction: csat,
    })
  })

  activities.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  tickets.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return { tickets, customers, agents, activities, messages, departments: [...DEPARTMENTS] }
}

const FIRST_RESPONSE: Record<TicketCategory, (name: string) => string> = {
  Technical: (n) => `Hi ${n}, thanks for the detailed report. I've reproduced the behaviour on our side and I'm working on it now — I'll update you here as soon as I know more.`,
  Billing: (n) => `Hi ${n}, thanks for flagging this. I'm reviewing the billing records for your account and will confirm the next steps shortly.`,
  Account: (n) => `Hi ${n}, thanks for getting in touch. I'm verifying the account details now and will help you get this sorted.`,
  'Feature Request': (n) => `Hi ${n}, thank you for the suggestion. I've shared it with our product team and will let you know what they say.`,
  General: (n) => `Hi ${n}, thanks for your question. I'm checking with the relevant team and will come back to you with a complete answer.`,
}

const INTERNAL_NOTE: Record<TicketCategory, string> = {
  Technical: 'Reproduced on staging. Escalated to engineering with logs and steps attached — waiting for a fix estimate.',
  Billing: 'Payment gateway logs checked. Waiting for finance approval before processing the change.',
  Account: 'Identity verified against the account owner on file. Safe to proceed with the change.',
  'Feature Request': 'Product team says this is on the roadmap but not committed for this quarter.',
  General: 'Checked with the compliance team; drafting a response with the relevant documentation.',
}

const RESOLUTION: Record<TicketCategory, string> = {
  Technical: "Good news — a fix has been deployed and I've confirmed it on your account. Could you check on your side and let us know if anything still looks wrong?",
  Billing: 'This has now been corrected. The updated invoice is available under Billing → Invoices, and any difference will be credited within 5–7 business days.',
  Account: 'All done — the change has been applied to your account. You may need to sign out and back in for it to take effect.',
  'Feature Request': "Thanks again for the suggestion. It's logged with our product team and we'll let you know when it ships. Marking this ticket as resolved for now.",
  General: 'I hope that answers your question. Feel free to reply here if you need anything else.',
}

const FOLLOW_UP = "Thanks for the update — is there an estimate for when this will be fixed? It's affecting our team daily."

const THANKS = ['That worked — thank you for the quick help!', 'Confirmed on our side. Thanks a lot.', 'Perfect, everything looks good now. Appreciate it.']
