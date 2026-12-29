import type { Code } from "../../data";
import { useCodeActions } from "../../hooks/useCodes";
import { Dialog } from "../Dialog";
import { CodeForm } from "../CodeForm";
export function EditModal({
  uid,
  code,
  close,
  notify,
}: {
  uid: string;
  code: Code;
  close: () => void;
  notify: (message: string) => void;
}) {
  const { update } = useCodeActions(uid);
  return (
    <Dialog label="Edit code" close={close} busy={update.isPending}>
      <h2>Edit</h2>
      <hr />
      <CodeForm
        code={code}
        busy={update.isPending}
        save={async (body) => {
          await update.mutateAsync({ id: code.id, body });
          notify("Details Updated");
          close();
        }}
      />
    </Dialog>
  );
}
