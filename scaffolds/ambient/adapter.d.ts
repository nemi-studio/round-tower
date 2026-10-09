/** Proposal only: implement AFTER final artwork and shared UI approval. */
export interface AmbientSize {
  /** CSS dimensions of the 16:9 artwork rectangle, not quality-scaled pixels. */
  width: number;
  height: number;
  devicePixelRatio: number;
}
export interface TowerAmbientAdapter {
  /** Calls the SAME canonical production renderAt; never installs look/input handlers.
   * The source owns modulo-loop state, authored orientation, FOV and clipping.
   * Feed completed-cost samples to the unchanged quality controller here.
   * No independent RAF, timer or wall-clock route progression is permitted. */
  renderAt(routeSeconds: number, frame: {now: number; intervalMs: number | null}): void;
  /** Resolves only after the first real GPU frame completes and passes health checks.
   * Reject on context loss, shader/import failure or failed GPU completion.
   * Do not reveal an opaque empty frame over the poster. */
  completeFirstFrame(): Promise<void>;
  /** Cache host dimensions; preserve the canonical 16:9 projection exactly.
   * Reuse production buffer sizing at initial tier 1.00, then 0.85 / 0.70 only.
   * Never resize CSS presentation or query layout in the per-frame path. */
  resize(size: AmbientSize): void;
  /** Suspend/clear meter queries on pause using the unchanged production policy.
   * Paused time must not count as loading/calibration/render cost. */
  setActive(active: boolean): void;
  /** Cancel async setup, release GPU resources and remove its own canvas. */
  dispose(): void;
}
export interface AdapterMount {
  mount: HTMLElement;
  signal: AbortSignal;
  initialQuality: 1;
  onFatal: () => void;
}
export type CreateTowerAmbientAdapter = (options: AdapterMount) => Promise<TowerAmbientAdapter>;
