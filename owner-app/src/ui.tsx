import { useEffect, useRef, useId, type ReactNode, type FormEvent } from 'react';
import {
  Timer,
  ShieldCheck,
  HardDrive,
  Download,
  RefreshCw,
  BookOpen,
  Play,
  Square,
  ChevronDown,
  CalendarDays,
  Compass,
  FileClock,
  HardHat,
  ContactRound,
  Users,
  Coins,
  Settings,
  LogOut,
  ReceiptText,
  CarFront,
  Search,
  X,
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Camera,
  Mail,
  FileText,
  MapPin,
  Menu,
  Phone,
  type LucideIcon,
} from 'lucide-react';
const icons: Record<string, LucideIcon> = {
  clock: Timer,
  privacy: ShieldCheck,
  storage: HardDrive,
  download: Download,
  refresh: RefreshCw,
  help: BookOpen,
  play: Play,
  stop: Square,
  expand: ChevronDown,
  tour: Compass,
  invoice: FileClock,
  Today: CalendarDays,
  Jobs: HardHat,
  Customers: ContactRound,
  Team: Users,
  Money: Coins,
  Settings,
  logout: LogOut,
  receipt: ReceiptText,
  car: CarFront,
  search: Search,
  close: X,
  plus: Plus,
  back: ChevronLeft,
  next: ChevronRight,
  arrow: ArrowRight,
  camera: Camera,
  mail: Mail,
  file: FileText,
  pin: MapPin,
  menu: Menu,
  phone: Phone,
};
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const Glyph = icons[name] ?? ReceiptText;
  return <Glyph size={size} strokeWidth={1.75} aria-hidden="true" />;
}
export function Brand() {
  return (
    <div className="wordmark">
      <svg width="46" height="48" viewBox="0 0 46 48" fill="none" aria-hidden="true">
        <path d="M23 1 44 11 23 21 2 11Z" fill="#f9b48e" />
        <path
          d="M2 13.6 13 18.8V29L2 23.8ZM15 19.8 22 23.1V33.3L15 30ZM2 26.2 8.7 29.4V40L2 36.8ZM10.8 30.4 22 35.7V46.3L10.8 41Z"
          fill="#ed784e"
        />
        <path
          d="M24 23.1 35 17.9V28.1L24 33.3ZM37 16.9 44 13.6V23.8L37 27.1ZM24 35.7 30.7 32.5V43.1L24 46.3ZM32.8 31.5 44 26.2V36.8L32.8 42.1Z"
          fill="#ba432a"
        />
      </svg>
      <span>
        MCC <b>Office</b>
      </span>
    </div>
  );
}
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function ErrorText({ message }: { message: string }) {
  return message ? (
    <p className="error" role="alert">
      {message}
    </p>
  ) : null;
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    heading = useId();
  useEffect(() => {
    const dialog = ref.current,
      previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      aria-labelledby={heading}
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="dialog-head">
        <h2 id={heading}>{title}</h2>
        <button className="icon-button" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Form({ onSubmit, children }: { onSubmit: (data: FormData) => void; children: ReactNode }) {
  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget));
      }}
    >
      {children}
    </form>
  );
}
export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <Icon name="receipt" size={56} />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
