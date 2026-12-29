import QRCode from "react-qr-code";
import { IconTrash } from "@tabler/icons-react";
import { useCodeActions } from "../../hooks/useCodes";
import { CodeForm } from "../CodeForm";
import { CopyButton } from "../CopyButton";
export function QRFormCard({
  uid,
  link,
  clear,
  notify,
}: {
  uid: string;
  link: string;
  clear: () => void;
  notify: (message: string) => void;
}) {
  const { create } = useCodeActions(uid);
  return (
    <section className="card">
      <CodeForm
        disabled={!uid}
        busy={create.isPending}
        save={async (values) => {
          await create.mutateAsync({
            ...values,
            link,
            id: crypto.randomUUID(),
          });
          notify("Code Saved");
          clear();
        }}
      >
        <QRCode className="qr" value={link} />
        <div className="row pair">
          <CopyButton value={link} />
          <button type="button" className="btn outline" onClick={clear}>
            Clear
            <IconTrash />
          </button>
        </div>
      </CodeForm>
    </section>
  );
}
