/** Times the last fight for the dev console: how long it took, and what it cost the hero. */
export class FightMeter {
  private sec = 0;
  private quietSec = 0;
  private taken = 0;
  private beaten: string[] = [];
  private isOn = false;
  summary = 'No fight yet';

  hurt(amount: number): void {
    this.begin();
    this.taken += amount;
  }

  beat(name: string): void {
    this.begin();
    this.beaten.push(name);
  }

  private begin(): void {
    if (this.isOn) return;
    this.isOn = true;
    this.sec = 0;
    this.taken = 0;
    this.beaten = [];
  }

  step(dt: number, inFight: boolean, maxHp: number): void {
    if (inFight) this.begin();
    if (!this.isOn) return;
    this.quietSec = inFight ? 0 : this.quietSec + dt;
    if (inFight) this.sec += dt;
    if (this.quietSec < 1.5) return;
    this.isOn = false;
    this.quietSec = 0;
    const who = this.beaten.length === 0 ? 'nobody beaten' : `${this.beaten.length} beaten (${this.beaten.slice(0, 3).join(', ')}${this.beaten.length > 3 ? '…' : ''})`;
    this.summary = `${this.sec.toFixed(1)}s · took ${Math.round(this.taken)} (${Math.round((this.taken / Math.max(1, maxHp)) * 100)}% of health)\n${who}`;
  }
}
