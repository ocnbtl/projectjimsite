export type AdminAccount = {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'crew';
  active: number;
  linked: number;
  created_at: string;
  eventId: string | null;
  lastAction: string | null;
  assigned: number;
  started: number | null;
};
export type AdminEvent = {
  id: string;
  actor: string;
  action: string;
  subject: string | null;
  created_at: string;
};
export type AdminSummary = {
  accounts: AdminAccount[];
  events: AdminEvent[];
  health: {
    used_bytes: number;
    cap_bytes: number;
    open_jobs: number;
    missing_photos: number;
    waiting: number;
    open_shifts: number;
    receipts: number;
  };
  dashboardUrl: string;
};

export function needsCheck(member: AdminAccount) {
  if (member.role !== 'crew') return false;
  if (!member.active) return member.lastAction !== 'Confirmed Cloudflare removal';
  if (member.lastAction === 'Restored crew access') return true;
  return !member.linked && member.lastAction !== 'Confirmed Cloudflare listing';
}
