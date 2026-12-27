import { Button, Text } from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { legacyCodes } from "../legacy";
import { useCodeActions, type Code } from "../data";
export function ImportCodes({ uid, codes }: { uid: string; codes: Code[] }) {
  const { create } = useCodeActions(uid);
  const restore = useMutation({
    mutationFn: async () => {
      const existing = new Set(codes.map((c) => c.id));
      const old = await legacyCodes(uid);
      let count = 0;
      for (const code of old) {
        if (existing.has(code.id)) continue;
        await create.mutateAsync(code);
        count++;
      }
      return count;
    },
  });
  return (
    <>
      <Button
        variant="subtle"
        size="xs"
        loading={restore.isPending}
        onClick={() => restore.mutate()}
      >
        Import previous SandyScan codes
      </Button>
      {restore.isError && (
        <Text role="alert">
          Couldn’t finish importing. Sign in again with the original Google
          account or{" "}
          <a
            href="https://sandy-scan.web.app/"
            rel="noreferrer"
            target="_blank"
          >
            open the previous site
          </a>
          .
        </Text>
      )}
      {restore.isSuccess && (
        <Text role="status">Imported {restore.data} {restore.data === 1 ? "code" : "codes"}</Text>
      )}
    </>
  );
}
