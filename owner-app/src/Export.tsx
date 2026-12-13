import { useState } from 'react';

import { api } from './api';
import { exportCsv } from '../shared/csv';
import { ErrorText } from './ui';
export function Export({ kinds, all = false }: { kinds: string[]; all?: boolean }) {
  const [busy, setBusy] = useState(''),
    [error, setError] = useState('');
  async function download(kind: string) {
    setBusy(`Preparing ${kind}…`);
    setError('');
    try {
      let cursor = '',
        columns: string[] = [],
        rows: Record<string, unknown>[] = [];
      do {
        const page = await api<{ columns: string[]; rows: Record<string, unknown>[]; next: string | null }>(
          `export/${kind}?cursor=${encodeURIComponent(cursor)}`,
        );
        columns = page.columns;
        rows.push(...page.rows);
        cursor = page.next ?? '';
        setBusy(`Preparing ${kind}: ${rows.length} records…`);
      } while (cursor);
      const url = URL.createObjectURL(
        new Blob([exportCsv(rows, columns)], { type: 'text/csv;charset=utf-8' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = `mcc-${kind}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not finish the export. No partial file was downloaded.',
      );
    } finally {
      setBusy('');
    }
  }
  return (
    <div className="actions">
      {kinds.map((kind) => (
        <button
          key={kind}
          disabled={!!busy}
          onClick={() => {
            void download(kind);
          }}
        >
          Export {all ? 'all ' + kind + ' (CSV)' : kind}
        </button>
      ))}
      {busy && <span role="status">{busy}</span>}
      <ErrorText message={error} />
    </div>
  );
}
