import type { operations } from "./api.generated";
import { clientFor } from "./api";
export type Code =
  operations["post_sandyscan_codes"]["requestBody"]["content"]["application/json"];
export type Edit =
  operations["patch_sandyscan_codes_id"]["requestBody"]["content"]["application/json"];

async function requireData<T>(
  request: Promise<{ data?: T; response: Response }>,
) {
  const { data, response } = await request;
  if (!response.ok || data === undefined)
    throw Object.assign(new Error("Unable to access codes"), {
      status: response.status,
    });
  return data;
}
export function codesFor(uid: string) {
  const api = clientFor(uid);
  return {
    list: (signal?: AbortSignal) =>
      requireData(api.GET("/sandyscan/codes", { signal })),
    create: (body: Code) => requireData(api.POST("/sandyscan/codes", { body })),
    update: ({ id, body }: { id: string; body: Edit }) =>
      requireData(
        api.PATCH("/sandyscan/codes/{id}", { params: { path: { id } }, body }),
      ),
    remove: (id: string) =>
      requireData(
        api.DELETE("/sandyscan/codes/{id}", { params: { path: { id } } }),
      ),
  };
}
