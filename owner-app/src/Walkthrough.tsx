import { useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './ui';

const expense = {
  target: 'expense',
  title: 'Keep the receipt with the job',
  text: 'Pick the job and enter what you spent. After you save, you can attach a photo of the receipt.',
};
const week = {
  target: 'week',
  title: 'See what’s on the schedule',
  text: 'The number under each date counts that day’s jobs. Tap a date, then a job to see its address and what needs doing.',
};
const ownerSteps = [
  {
    target: 'job',
    title: 'Start with a job',
    text: 'In New job, choose a name under Customer or tap “+ Add a new customer.” Name the job and save it as a Lead if you don’t have a date yet.',
  },
  expense,
  week,
  {
    target: 'review',
    title: 'Catch up on paperwork',
    text: 'Each number opens a list. Check the crew’s purchases, find expenses that need a receipt, or see who still owes you money before you call.',
  },
];
const crewSteps = [
  {
    target: 'clock',
    title: 'Track time on a job',
    text: 'When work starts, choose your assigned job and tap Clock in. You can close the app. Return here to Clock out before switching jobs.',
  },
  expense,
  {
    target: 'mileage',
    title: 'Log a trip',
    text: 'Enter the vehicle, trip purpose and odometer readings. The office calculates the miles for you.',
  },
  week,
  {
    target: 'recent',
    title: 'Check your expenses',
    text: 'See the status of your recent submissions here. If you missed a receipt, you can still attach it while the expense is awaiting review.',
  },
];

type Props = {
  owner: boolean;
  replay: boolean;
  newJob: () => void;
  hasCustomer: boolean;
  onClose: () => void;
};
export function Walkthrough({ owner, replay, newJob, hasCustomer, onClose }: Props) {
  const key = 'mcc-office-tour-v1-' + (owner ? 'owner' : 'crew');
  const [show] = useState(() => {
    try {
      return replay || localStorage.getItem(key) !== 'done';
    } catch {
      return true;
    }
  });
  const [index, setIndex] = useState(0);
  const steps = owner ? ownerSteps : crewSteps;
  const step = steps[index];
  const last = index === steps.length - 1;
  const dialog = useRef<HTMLDialogElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const scroll = window.scrollY;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = before;
      window.scrollTo(0, scroll);
    };
  }, []);

  useLayoutEffect(() => {
    const layer = dialog.current,
      focus = ring.current,
      tip = card.current;
    if (!layer || !focus || !tip) return;
    const target = document.querySelector<HTMLElement>('[data-guide="' + step.target + '"]');
    if (!target) return;
    function position(layer: HTMLElement, focus: HTMLElement, tip: HTMLElement, target: HTMLElement) {
      const width = layer.clientWidth,
        height = layer.clientHeight;
      const box = target.getBoundingClientRect();
      const gap = 20;
      const tipHeight = tip.offsetHeight;
      const spotlightHeight = Math.min(box.height, Math.max(0, height - tipHeight - gap - 28));
      const delta = box.top + spotlightHeight + gap + tipHeight + 12 - height;
      if (
        box.top < 12 ||
        box.top + spotlightHeight > height - 12 ||
        (delta > 0 && box.top < tipHeight + gap + 12)
      ) {
        window.scrollBy(0, box.top - 16);
      }
      // At the bottom of the document there may be no room to scroll the
      // target to the top. In that case, leave space for the card above it.
      const y = target.getBoundingClientRect().top;
      if (y + spotlightHeight + gap + tipHeight > height - 10 && y < tipHeight + gap + 12) {
        window.scrollBy(0, y - tipHeight - gap - 12);
      }
      const rect = target.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const below = rect.top + spotlightHeight + gap;
      const top = below + tipHeight <= height - 10 ? below : rect.top - tipHeight - gap;
      Object.assign(focus.style, {
        left: rect.left - 4 + 'px',
        top: rect.top - 4 + 'px',
        width: rect.width + 8 + 'px',
        height: spotlightHeight + 8 + 'px',
      });
      tip.style.left =
        Math.max(12, Math.min(width - tip.offsetWidth - 12, center - tip.offsetWidth / 2)) + 'px';
      tip.style.top = Math.max(10, Math.min(top, height - tipHeight - 10)) + 'px';
    }
    const place = () => position(layer, focus, tip, target);
    place();
    const observer = new ResizeObserver(place);
    for (const el of [layer, tip, target, document.body]) observer.observe(el);
    window.addEventListener('resize', place);
    tip.scrollTop = 0;
    next.current?.focus({ preventScroll: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
    };
  }, [step]);

  function finish(open = false) {
    try {
      localStorage.setItem(key, 'done');
    } catch {
      /* Storage may be disabled. */
    }
    onClose();
    if (open) {
      newJob();
      return;
    }
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('.page-head h1')?.focus({ preventScroll: true }),
    );
  }
  if (!show) return null;
  return (
    <dialog
      className="tour"
      ref={dialog}
      aria-label="MCC Office quick tour"
      aria-describedby="tour-instructions"
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
    >
      <div className="tour-ring" ref={ring} aria-hidden="true" />
      <div className="tour-card" ref={card}>
        <div className="tour-top">
          <span>
            <Icon name="tour" size={18} /> Quick tour · {index + 1} of {steps.length}
          </span>
          {!last && (
            <button className="link" onClick={() => finish()}>
              Skip tour
            </button>
          )}
        </div>
        <div id="tour-instructions" aria-live="polite" aria-atomic="true">
          <div key={index} className="tour-copy">
            <h2>{step.title}</h2>
            <p>
              {step.target === 'job' && !hasCustomer
                ? 'Enter the customer’s name, then tap “Save and continue to job.” Give the job a name and save it as a Lead if you don’t have a date yet.'
                : step.text}
            </p>
            {step.target === 'job' && (
              <button className="link" onClick={() => finish(true)}>
                Open New job <Icon name="arrow" size={16} />
              </button>
            )}
          </div>
        </div>
        <div className="tour-controls">
          <div className="tour-progress" aria-hidden="true">
            {steps.map((s, i) => (
              <i key={s.target} className={i === index ? 'current' : ''} />
            ))}
          </div>
          {index > 0 && <button onClick={() => setIndex(index - 1)}>Back</button>}
          <button ref={next} className="primary" onClick={() => (last ? finish() : setIndex(index + 1))}>
            {last ? 'Done' : 'Next'}
            {!last && <Icon name="next" size={16} />}
          </button>
        </div>
      </div>
    </dialog>
  );
}
