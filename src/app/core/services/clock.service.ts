import { Service } from '@angular/core';

const DEMO_EPOCH = Date.parse('2026-12-23T09:00:00+12:00');

@Service()
export class ClockService {
  private sequence = 0;

  nowIso(): string {
    const timestamp = new Date(DEMO_EPOCH + this.sequence * 1000)
      .toISOString()
      .replace('.000Z', 'Z');
    this.sequence += 1;
    return timestamp;
  }

  reset(): void {
    this.sequence = 0;
  }
}
