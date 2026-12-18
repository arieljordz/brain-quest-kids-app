import { useQuery } from '@tanstack/react-query';
import { authedRequest } from '../auth/session';

/** The phone's time zone (e.g. "Asia/Manila"), so "this week" means the parent's week. */
export function deviceTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** A child's progress report (GET /children/:id/report). Always fetched fresh: it needs the server. */
export function useChildReport(childId) {
  return useQuery({
    queryKey: ['report', childId],
    enabled: Boolean(childId),
    staleTime: 0,
    queryFn: () =>
      authedRequest(`/children/${childId}/report?tz=${encodeURIComponent(deviceTimeZone())}`),
  });
}
