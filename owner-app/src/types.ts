export type Row = Record<string, string | number | null> & { id: string };
export type Person = { operator?:boolean; id: string; name: string; email: string; role: 'owner' | 'crew' };
export type State = {
  me: Person;
  jobs: Row[];
  customers: Row[];
  expenses: Row[];
  mileage: Row[];
  invoices: Row[];
  team: Row[];
  notes: Row[];
  activity: Row[];
  shifts: Row[];
  assignments: Row[];
  imports: Row[];
  truncated: boolean;
  cursors: Record<string, string>;
  storage?: { used_bytes: number; cap_bytes: number };
};
export type Page = 'Today' | 'Jobs' | 'Customers' | 'Money' | 'Team' | 'Settings';
export type Kind = 'customers' | 'jobs' | 'expenses' | 'mileage' | 'invoices';
export type Editor = {
  kind: Kind;
  row?: Row;
  jobId?: string;
  customerId?: string;
  startJob?: boolean;
  date?: string;
};
export const dollars = (cents: unknown) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(cents || 0) / 100);
export const words = (text: unknown) =>
  String(text ?? '')
    .replaceAll('_', ' ')
    .replace(/^./, (s) => s.toUpperCase());
export const today = () => dateKey(new Date());
export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
export const dayOf = (key: string) => new Date(key + 'T12:00:00');
export const shortDate = (value: unknown) =>
  value
    ? dayOf(String(value)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'No date';
export type Ledger = 'expenses' | 'invoices' | 'mileage';
export type MoneyView = { tab: Ledger; filter?: string; month?: string };
