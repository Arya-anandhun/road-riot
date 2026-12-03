// localStorage that never throws (private mode, full disk, sandboxed iframes). Same keys as always:
// marinaHeat.* (the first save format), rush.*, roadRiot.* — never rename a key, old saves depend on them.
export interface Store { get(k: string): string | null; set(k: string, v: unknown): void }

export const store: Store = {
  get(k){ try { return localStorage.getItem(k); } catch (e){ return null; } },
  set(k, v){ try { localStorage.setItem(k, v as string); } catch (e){} },
};
