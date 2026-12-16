import { QueryClient } from '@tanstack/react-query';

// Shared TanStack Query client. Server data (profiles, progress, reports) is fetched through it.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30 * 1000,
    },
  },
});
