import { create } from 'zustand';

/**
 * The logged-in parent on this device. Plain state only: the actions that talk to the API and
 * SecureStore live in src/auth/session.js.
 *
 * status: 'loading' (reading the saved session at startup) | 'signedOut' | 'signedIn'
 */
export const useAuthStore = create((set) => ({
  status: 'loading',
  parent: null, // { id, name, email }
  accessToken: null,
  refreshToken: null,

  setSession: ({ parent, accessToken, refreshToken }) =>
    set((s) => ({
      status: 'signedIn',
      parent: parent ?? s.parent,
      accessToken,
      refreshToken,
    })),
  setParent: (parent) => set({ parent }),
  setSignedOut: () =>
    set({ status: 'signedOut', parent: null, accessToken: null, refreshToken: null }),
}));
