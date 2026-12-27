/** Only controls how long the portrait stays visible; the tap confirms discovery. */
export class CardRevealTimer {
  private timer: ReturnType<typeof setTimeout> | null = null;
  constructor(
    private readonly reveal: () => void,
    private readonly complete: () => void,
  ) {}
  open() {
    if (this.timer !== null) return;
    this.reveal();
    this.timer = setTimeout(() => {
      this.timer = null;
      this.complete();
    }, 3000);
  }
  cancel() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}
