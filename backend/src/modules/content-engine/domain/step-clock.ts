/**
 * How long each step of a piece of work took, for one line in the log. Steps
 * of the same name add up, also when they overlap.
 */
export class StepClock {
  private readonly startedAt = Date.now();
  private readonly steps = new Map<string, { ms: number; times: number }>();

  get used(): boolean {
    return this.steps.size > 0;
  }

  async time<T>(step: string, work: () => Promise<T>): Promise<T> {
    const from = Date.now();
    try {
      return await work();
    } finally {
      const so = this.steps.get(step) ?? { ms: 0, times: 0 };
      this.steps.set(step, {
        ms: so.ms + Date.now() - from,
        times: so.times + 1,
      });
    }
  }

  summary(): { ms: number; steps: Record<string, string> } {
    return {
      ms: Date.now() - this.startedAt,
      steps: Object.fromEntries(
        [...this.steps].map(([step, { ms, times }]) => [
          step,
          `${ms} ms in ${times}`,
        ]),
      ),
    };
  }
}
