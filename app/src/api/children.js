import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authedRequest } from '../auth/session';
import { useSessionStore } from '../stores/sessionStore';
import { useProgressStore } from '../stores/progressStore';
import { useEquipQueue, useResultQueue } from '../sync';

/** The logged-in parent's children (GET /children), shared by every screen that needs them. */
export const CHILDREN_KEY = ['children'];

// The API allows this many children per parent (SRS decision Q5).
export const MAX_CHILDREN = 5;

export function useChildren() {
  return useQuery({
    queryKey: CHILDREN_KEY,
    queryFn: async () => (await authedRequest('/children')).children,
  });
}

export function useChild(id) {
  const query = useChildren();
  return { ...query, child: query.data?.find((c) => c.id === id) ?? null };
}

export function useSaveChild() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...fields }) => {
      const res = id
        ? await authedRequest(`/children/${id}`, { method: 'PATCH', body: fields })
        : await authedRequest('/children', { method: 'POST', body: fields });
      return res.child;
    },
    onSuccess: (child) => {
      // Keep the active child's name and avatar in step with the edit.
      const { activeChild, setActiveChild } = useSessionStore.getState();
      if (activeChild?.id === child.id) {
        setActiveChild({ id: child.id, displayName: child.displayName, avatarId: child.avatarId });
      }
      return queryClient.invalidateQueries({ queryKey: CHILDREN_KEY });
    },
  });
}

export function useDeleteChild() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => authedRequest(`/children/${id}`, { method: 'DELETE' }),
    onSuccess: (_data, id) => {
      useSessionStore.getState().forgetChild(id);
      useProgressStore.getState().forgetChild(id);
      useResultQueue.getState().forgetChild(id);
      useEquipQueue.getState().forgetChild(id);
      return queryClient.invalidateQueries({ queryKey: CHILDREN_KEY });
    },
  });
}
