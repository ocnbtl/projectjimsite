import { WorkerEntrypoint } from 'cloudflare:workers';
import type { Env } from './env';

// Only available over the crew verifier's named service binding. Never expose roster data.
export class CrewEligibility extends WorkerEntrypoint<Env> {
  async eligible(address: string): Promise<boolean> {
    if (typeof address !== 'string' || address.length > 254 || !address.includes('@')) return false;
    const row = await this.env.DB.prepare(
      "SELECT 1 AS allowed FROM members m JOIN user u ON u.id=m.user_id WHERE u.email=? AND m.role='crew' AND m.active=1",
    )
      .bind(address.trim().toLowerCase())
      .first<{ allowed: number }>();
    return row?.allowed === 1;
  }
}
