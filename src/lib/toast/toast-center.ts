/** Kinds of toast; `loading` stays until it is replaced or dismissed. */
export type ToastTone = 'success' | 'error' | 'info' | 'loading';

export type Toast = { id: number; tone: ToastTone; message: string };

type Listener = (toasts: readonly Toast[]) => void;

type ShowOptions = { duration?: number };

/**
 * Keeps the toasts on screen and their timers. UI-free so any layer can report what happened
 * (a save, a failure, a background refresh); the ToastHost component draws the current list.
 */
export class ToastCenter {
  public static readonly defaultDuration: number = 4000;
  public static readonly errorDuration: number = 6000;
  public static readonly maxVisible: number = 3;

  private toasts: readonly Toast[] = [];
  private readonly listeners: Set<Listener> = new Set();
  private readonly timers: Map<number, ReturnType<typeof setTimeout>> = new Map();
  private nextId: number = 1;

  public get current(): readonly Toast[] {
    return this.toasts;
  }

  /** Also clears earlier errors: once something worked, an old failure is no longer news. */
  public success(message: string, options?: ShowOptions): number {
    this.dismissErrors();
    return this.show('success', message, options);
  }

  public error(message: string, options?: ShowOptions): number {
    return this.show('error', message, { duration: ToastCenter.errorDuration, ...options });
  }

  public info(message: string, options?: ShowOptions): number {
    return this.show('info', message, options);
  }

  /** A toast with a spinner that stays until `update` or `dismiss` is called with its id. */
  public loading(message: string): number {
    return this.show('loading', message, { duration: 0 });
  }

  /** Turns a toast (usually a `loading` one) into another kind, restarting its timer. */
  public update(id: number, tone: Exclude<ToastTone, 'loading'>, message: string): void {
    if (!this.toasts.some((toast) => toast.id === id)) {
      this.show(tone, message);
      return;
    }
    if (tone === 'success') this.dismissErrors();
    this.set(this.toasts.map((toast) => (toast.id === id ? { id, tone, message } : toast)));
    this.schedule(id, tone === 'error' ? ToastCenter.errorDuration : ToastCenter.defaultDuration);
  }

  public dismiss(id: number): void {
    this.clearTimer(id);
    if (this.toasts.some((toast) => toast.id === id)) this.set(this.toasts.filter((toast) => toast.id !== id));
  }

  public clear(): void {
    for (const id of this.timers.keys()) this.clearTimer(id);
    this.set([]);
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private show(tone: ToastTone, message: string, { duration = ToastCenter.defaultDuration }: ShowOptions = {}): number {
    // The same message twice in a row (e.g. a double tap) shows once, with a fresh timer.
    const same = this.toasts.find((toast) => toast.tone === tone && toast.message === message);
    if (same) {
      this.schedule(same.id, duration);
      return same.id;
    }
    const id = this.nextId++;
    const kept = [...this.toasts, { id, tone, message }];
    for (const old of kept.slice(0, Math.max(kept.length - ToastCenter.maxVisible, 0))) this.clearTimer(old.id);
    this.set(kept.slice(-ToastCenter.maxVisible));
    this.schedule(id, duration);
    return id;
  }

  private dismissErrors(): void {
    for (const old of this.toasts.filter((toast) => toast.tone === 'error')) this.dismiss(old.id);
  }

  private schedule(id: number, duration: number): void {
    this.clearTimer(id);
    if (duration > 0) this.timers.set(id, setTimeout(() => this.dismiss(id), duration));
  }

  private clearTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) clearTimeout(timer);
    this.timers.delete(id);
  }

  private set(toasts: readonly Toast[]): void {
    this.toasts = toasts;
    for (const listener of this.listeners) listener(toasts);
  }
}

/** The app's one toast center. */
export const toast: ToastCenter = new ToastCenter();
