import type { Code } from "../../data";
import { useCodeActions } from "../../hooks/useCodes";
import { Dialog } from "../Dialog";
export function DeleteModal({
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
  const { remove } = useCodeActions(uid);
  return (
    <Dialog label="Delete code" close={close} busy={remove.isPending}>
      <h2>Delete this code?</h2>
      <hr />
      <span className="large">{code.name}</span>
      {remove.isError && <span role="alert">Please Try Again</span>}
      <div className="row pair">
        <button
          className="btn outline"
          disabled={remove.isPending}
          onClick={close}
        >
          Back
        </button>
        <button
          className="btn danger"
          disabled={remove.isPending}
          onClick={() =>
            remove.mutate(code.id, {
              onSuccess: () => {
                notify("Code Deleted");
                close();
              },
            })
          }
        >
          Delete
        </button>
      </div>
    </Dialog>
  );
}
