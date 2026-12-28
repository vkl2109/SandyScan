import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { operations } from "./api.generated";
import { clientFor } from "./api";
export type Code =
  operations["post_sandyscan_codes"]["requestBody"]["content"]["application/json"];
type Edit =
  operations["patch_sandyscan_codes_id"]["requestBody"]["content"]["application/json"];
function result<T>({ data, response }: { data?: T; response: Response }) {
  if (!response.ok || !data) throw Error("Unable to access codes");
  return data;
}
export function useCodes(uid: string) {
  return useQuery({
    queryKey: ["codes", uid],
    enabled: !!uid,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: "always",
    retry: false,
    queryFn: async ({ signal }) => {
      const api = clientFor(uid);
      return result(await api.GET("/sandyscan/codes", { signal }));
    },
  });
}
export function useCodeActions(uid: string) {
  const cache = useQueryClient();
  const api = clientFor(uid);
  const onSuccess = () => cache.invalidateQueries({ queryKey: ["codes", uid] });
  const create = useMutation({
    onSuccess,
    mutationFn: async (body: Code) =>
      result(await api.POST("/sandyscan/codes", { body })),
  });
  const update = useMutation({
    onSuccess,
    mutationFn: async ({ id, body }: { id: string; body: Edit }) =>
      result(
        await api.PATCH("/sandyscan/codes/{id}", {
          params: { path: { id } },
          body,
        }),
      ),
  });
  const remove = useMutation({
    onSuccess,
    mutationFn: async (id: string) =>
      result(
        await api.DELETE("/sandyscan/codes/{id}", { params: { path: { id } } }),
      ),
  });
  return { create, update, remove };
}
