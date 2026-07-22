export const BRAND = {
  name: "OMNIREXIS CRM",
  tagline: "Intelligence, Automated.",
  /** Official Omnirexis brand assets (copied from Logo Files pack into /public/brand). */
  logo: {
    /** Main full-colour wordmark (PNG) — sidebar + login */
    colorPng: "/brand/png/color-logo-no-background.png",
    /** Sharp SVG wordmark where supported */
    colorSvg: "/brand/svg/color-logo-no-background.svg",
    /** White wordmark for dark surfaces if needed */
    whiteSvg: "/brand/svg/white-logo-no-background.svg",
    whitePng: "/brand/png/white-logo-no-background.png",
    /** Favicon / app icon marks from official Favicons folder */
    favicon: "/favicon.ico",
    faviconPng: "/favicon.png",
    appleTouchIcon: "/apple-touch-icon.png",
    icon192: "/icon-192.png",
    icon512: "/icon-512.png",
    mark: "/brand/favicons/android.png",
  },
};

export const ROLES = [
  { id: "owner", label: "Owner" },
  { id: "administrator", label: "Administrator" },
  { id: "sales_manager", label: "Sales Manager" },
  { id: "sales_user", label: "Sales User" },
  { id: "consultant", label: "Consultant" },
  { id: "viewer", label: "Viewer" },
] as const;

export const LEAD_STATUSES = [
  { id: "new", label: "New", color: "#38BDF8" },
  { id: "attempted_contact", label: "Attempted contact", color: "#818CF8" },
  { id: "contacted", label: "Contacted", color: "#A78BFA" },
  { id: "qualified", label: "Qualified", color: "#34D399" },
  { id: "meeting_booked", label: "Meeting booked", color: "#FBBF24" },
  { id: "proposal_sent", label: "Proposal sent", color: "#F59E0B" },
  { id: "negotiation", label: "Negotiation", color: "#FB923C" },
  { id: "won", label: "Won", color: "#10B981" },
  { id: "lost", label: "Lost", color: "#F43F5E" },
  { id: "not_suitable", label: "Not suitable", color: "#94A3B8" },
] as const;

export const LEAD_SOURCES = [
  "Website",
  "Referral",
  "LinkedIn",
  "Cold outreach",
  "Event",
  "Partner",
  "Inbound form",
  "Existing client",
] as const;

export const TASK_TYPES = [
  { id: "call", label: "Call" },
  { id: "email", label: "Email" },
  { id: "follow_up", label: "Follow-up" },
  { id: "meeting", label: "Meeting" },
  { id: "proposal", label: "Proposal" },
  { id: "review", label: "Review" },
  { id: "admin", label: "Admin" },
  { id: "other", label: "Other" },
] as const;

export const TASK_PRIORITIES = [
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
  { id: "urgent", label: "Urgent" },
] as const;

export const COMM_TYPES = [
  { id: "email", label: "Email" },
  { id: "call", label: "Call" },
  { id: "meeting", label: "Meeting" },
  { id: "note", label: "Note" },
  { id: "sms", label: "SMS" },
  { id: "voicemail", label: "Voicemail" },
  { id: "zoom", label: "Zoom" },
] as const;

export const DOC_TYPES = [
  { id: "proposal", label: "Proposal" },
  { id: "contract", label: "Contract" },
  { id: "quote", label: "Quote" },
  { id: "report", label: "Report" },
  { id: "discovery", label: "Discovery notes" },
  { id: "implementation", label: "Implementation plan" },
  { id: "meeting_summary", label: "Meeting summary" },
  { id: "file", label: "File" },
] as const;

export const AUTOMATION_TRIGGERS = [
  { id: "lead_created", label: "New lead created" },
  { id: "lead_status_changed", label: "Lead status changed" },
  { id: "deal_stage_changed", label: "Deal stage changed" },
  { id: "meeting_booked", label: "Meeting booked" },
  { id: "form_submitted", label: "Form submitted" },
  { id: "task_overdue", label: "Task overdue" },
  { id: "deal_inactive", label: "Deal inactive" },
  { id: "proposal_sent", label: "Proposal sent" },
  { id: "deal_won", label: "Deal won" },
  { id: "deal_lost", label: "Deal lost" },
] as const;

export const AUTOMATION_ACTIONS = [
  { id: "create_task", label: "Create task" },
  { id: "assign_owner", label: "Assign owner" },
  { id: "send_notification", label: "Send notification" },
  { id: "update_lead_status", label: "Update lead status" },
  { id: "update_deal_stage", label: "Update deal stage" },
  { id: "add_tag", label: "Add tag" },
  { id: "create_follow_up", label: "Create follow-up" },
  { id: "generate_email_draft", label: "Generate email draft" },
  { id: "create_zoom_meeting", label: "Create Zoom meeting" },
  { id: "add_calendar_event", label: "Add calendar event" },
  { id: "trigger_webhook", label: "Trigger webhook" },
  { id: "send_to_n8n", label: "Send data to n8n" },
] as const;

export const DEFAULT_WIDGETS = [
  "total_leads",
  "new_leads_week",
  "active_deals",
  "deals_won",
  "deals_lost",
  "pipeline_value",
  "expected_revenue",
  "overdue_tasks",
  "upcoming_meetings",
  "conversion_rate",
  "follow_ups_today",
  "recent_activity",
  "lead_sources",
  "pipeline_chart",
  "revenue_chart",
] as const;

export function labelOf<T extends { id: string; label: string }>(
  list: readonly T[],
  id: string,
) {
  return list.find((x) => x.id === id)?.label ?? id;
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function daysBetween(a: Date, b: Date = new Date()) {
  return Math.floor((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function fullName(first: string, last: string) {
  return `${first} ${last}`.trim();
}
