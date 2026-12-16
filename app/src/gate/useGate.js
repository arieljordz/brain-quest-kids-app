import { useEffect, useState } from 'react';
import { usePathname } from 'expo-router';
import { GATE_OPEN_MS, useGateStore } from '../stores/gateStore';

const CHECK_EVERY_MS = 15 * 1000;

/**
 * For gated screens: returns null while the gate is open, or the href of the gate (with a way
 * back to this screen) once it is closed or has expired. Re-checks every 15 seconds so an
 * expired gate takes effect even if the parent doesn't navigate.
 *
 *   const gateHref = useGateRedirect();
 *   if (gateHref) return <Redirect href={gateHref} />;
 */
export function useGateRedirect() {
  const pathname = usePathname();
  const passedAt = useGateStore((s) => s.passedAt);
  const [open, setOpen] = useState(() => useGateStore.getState().isOpen());

  useEffect(() => {
    const check = () => setOpen(useGateStore.getState().isOpen());
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    // Close exactly when the 5 minutes run out.
    const expiry = setTimeout(check, Math.max(0, passedAt + GATE_OPEN_MS - Date.now()) + 50);
    return () => {
      clearInterval(timer);
      clearTimeout(expiry);
    };
  }, [passedAt]);

  return open ? null : { pathname: '/gate', params: { next: pathname } };
}
