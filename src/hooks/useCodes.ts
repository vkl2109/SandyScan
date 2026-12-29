import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { codesFor } from "../data";

export function useCodes(uid: string) {
  const api = codesFor(uid);
  return useQuery({
    queryKey: ["codes", uid],
    enabled: !!uid,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: "always",
    retry: false,
    queryFn: ({ signal }) => api.list(signal),
  });
}

export function useCodeActions(uid: string) {
  const api = codesFor(uid);
  const cache = useQueryClient();
  const onSuccess = () => cache.invalidateQueries({ queryKey: ["codes", uid] });
  return {
    create: useMutation({ mutationFn: api.create, onSuccess }),
    update: useMutation({ mutationFn: api.update, onSuccess }),
    remove: useMutation({ mutationFn: api.remove, onSuccess }),
  };
}
