import { useEffect, useRef, useId, type ReactNode, type FormEvent } from 'react';
import {
  CalendarDays,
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
      <svg width="48" height="40" viewBox="0 0 48 40" fill="currentColor" aria-hidden="true">
        {[
          [0, 27, 23],
          [25, 27, 23],
          [10, 14, 23],
          [35, 14, 13],
          [24, 1, 24],
        ].map(([x, y, width]) => (
          <rect key={x} x={x} y={y} width={width} height="11" rx="1.4" />
        ))}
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
