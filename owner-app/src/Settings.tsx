import { Export } from './Export';
import { Icon } from './ui';
import type { State } from './types';

export function Settings({ state, replay }: { state: State; replay: () => void }) {
  const { me, storage } = state;
  const owner = me.role === 'owner';
  const mb = (bytes: number) => +(bytes / 1048576).toFixed(1);
  return (
    <div className="settings">
      <section>
        <h2>
          <Icon name="privacy" />
          Your account
        </h2>
        <div className="identity">
          <span className="initial">{me.name.slice(0, 1)}</span>
          <div>
            <strong>{me.name}</strong>
            <small>{me.email}</small>
          </div>
          <span className="badge">{owner ? 'Owner' : 'Crew'}</span>
        </div>
        <details>
          <summary>Sign-in & privacy</summary>
          <p>
            Use the one-time code sent to this email. If you need to change your address or can’t sign in, ask
            Ocean for help.
          </p>
          <p>
            Sign out on shared devices. Only authorized accounts can open receipts. The office has no ad
            tracking or session recording.
          </p>
        </details>
      </section>
      <section>
        <h2>
          <Icon name="tour" />
          Quick tour
        </h2>
        <p>
          {owner
            ? 'Walk through your first job, check the schedule and see which bills still need attention.'
            : 'See how to clock in, attach receipts and log trips on assigned jobs.'}
        </p>
        <button className="primary" onClick={replay}>
          <Icon name="play" size={16} />
          Replay quick tour
        </button>
      </section>
      {owner && (
        <>
          <section>
            <h2>
              <Icon name="storage" />
              Receipt photos
            </h2>
            {storage ? (
              <>
                <div className="space-used">
                  <strong>{mb(storage.cap_bytes - storage.used_bytes)} MB</strong> free of{' '}
                  {mb(storage.cap_bytes)} MB
                </div>
                <progress
                  value={storage.used_bytes}
                  max={storage.cap_bytes}
                  aria-label="Receipt storage used"
                />
                <small>Keep the original photos on your phone.</small>
              </>
            ) : (
              <p>Storage information is unavailable.</p>
            )}
            <details>
              <summary>Limits & backups</summary>
              <p>
                Each expense holds one compressed photo up to 512 KB. You’ll see reminders here at 70% and 85%
                full. At the limit, uploads pause. Saved photos stay in place and there’s no automatic charge.
              </p>
              <p>
                Ask Ocean for a full backup every week you use the office and before moving any records. Store
                it somewhere private. Only full backups include photos.
              </p>
            </details>
          </section>
          <section>
            <h2>
              <Icon name="download" />
              Download records
            </h2>
            <p>Choose a spreadsheet to save. Photos are separate.</p>
            <Export kinds={['customers', 'jobs', 'expenses', 'mileage', 'invoices']} />
            <details>
              <summary>Using the files</summary>
              <p>
                CSV files open in Excel or Numbers. Divide cents by 100 for dollars and odometer tenths by 10
                for miles.
              </p>
              <p>
                Use Import CSV in Money to bring in Invoice Simple or QuickBooks summaries. They won’t sync
                automatically.
              </p>
            </details>
          </section>
        </>
      )}
    </div>
  );
}
