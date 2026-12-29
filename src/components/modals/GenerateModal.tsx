import { useState } from "react";
import { IconRefreshDot } from "@tabler/icons-react";
import { Dialog } from "../Dialog";
export function GenerateModal({
  close,
  onRead,
}: {
  close: () => void;
  onRead: (value: string) => void;
}) {
  const [link, setLink] = useState("");
  return (
    <Dialog label="Generate" close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (link) onRead(link);
        }}
      >
        <input
          className="xl"
          aria-label="Link"
          placeholder="link"
          value={link}
          onChange={(e) => setLink(e.target.value)}
        />
        <button className="btn xl" disabled={!link}>
          <IconRefreshDot />
          Generate
        </button>
      </form>
    </Dialog>
  );
}
