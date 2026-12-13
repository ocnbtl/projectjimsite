export type AdminAccount = {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'crew';
  active: number;
  linked: number;
  created_at: string;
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
  crewKeyAvailable: boolean;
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

export function awaitingLogin(member: AdminAccount) {
  return member.role === 'crew' && !!member.active && !member.linked;
}
