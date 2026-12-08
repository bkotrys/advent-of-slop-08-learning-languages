/** One of the three sections of the page. */
export interface Panel {
  root: HTMLElement;
  /** Its tab was opened. `arg` is what follows "=" in the address, already decoded. */
  open(arg: string): void;
  /** Another tab was opened. */
  close(): void;
  /** A key pressed outside the text fields. Returns true when the panel used it. */
  key(event: KeyboardEvent): boolean;
  /** The address of its present state, without the "#". */
  hash(): string;
}
