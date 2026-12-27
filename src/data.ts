import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { operations } from "./api.generated";
import { clientFor } from "./api";
import { db } from "./auth";
export type Code =
  operations["post_sandyscan_codes"]["requestBody"]["content"]["application/json"];
type Edit =
  operations["patch_sandyscan_codes_id"]["requestBody"]["content"]["application/json"];
function result<T>({ data, response }: { data?: T; response: Response }) {
  if (!response.ok || !data) throw Error("Unable to access codes");
  return data;
}
export function useCodes(uid: string) {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["codes", uid],
    enabled: !!uid,
    retry: false,
    queryFn: async ({ signal }) => {
      const api = clientFor(uid);
      return result(await api.GET("/sandyscan/codes", { signal }));
    },
  });
  useEffect(() => {
    if (!uid) return;
    const refresh = () =>
      void cache.invalidateQueries({ queryKey: ["codes", uid] });
    // DELETE events do not support owner filters. RLS protects reads on refetch.
    const channel = db
      .channel("codes-" + uid)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sandyscan_codes" },
        refresh,
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") refresh();
      });
    return () => {
      void db.removeChannel(channel);
    };
  }, [uid, cache]);
  return query;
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
