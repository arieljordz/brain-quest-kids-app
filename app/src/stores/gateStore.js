import { create } from 'zustand';

/** How long a passed parental gate stays open while the parent is in a gated area (SRS §8.2). */
export const GATE_OPEN_MS = 5 * 60 * 1000;

/**
 * Parental gate state (memory only). The gate is a UI barrier for children, not security:
 * the API never relies on it (SRS §8.2).
 */
export const useGateStore = create((set, get) => ({
  passedAt: 0,
  pass: () => set({ passedAt: Date.now() }),
  // Leaving to the child area ends the gate.
  close: () => set({ passedAt: 0 }),
  isOpen: () => Date.now() - get().passedAt < GATE_OPEN_MS,
}));
