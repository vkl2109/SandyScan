import { useState, type ReactNode } from "react";
import { IconCloudUpload, IconReload } from "@tabler/icons-react";
import type { Code, Edit } from "../data";
import { ColorPicker } from "./utility/ColorPicker";
export function CodeForm({
  code,
  children,
  save,
  busy,
  disabled = false,
}: {
  code?: Code;
  children?: ReactNode;
  save: (values: Edit) => Promise<void>;
  busy: boolean;
  disabled?: boolean;
}) {
  const [name, setName] = useState(code?.name ?? "");
  const [notes, setNotes] = useState(code?.notes ?? "");
  const [color, setColor] = useState<Code["color"] | "">(code?.color ?? "blue");
  const [error, setError] = useState(false);
  const valid = name.trim() && !disabled && !busy;
  function reset() {
    setName(code?.name ?? "");
    setNotes(code?.notes ?? "");
    setColor(code?.color ?? "blue");
    setError(false);
  }
  return (
    <form
      aria-busy={busy}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) return;
        setError(false);
        try {
          await save({ name, notes, color: color || code?.color || "blue" });
        } catch {
          setError(true);
        }
      }}
    >
      <fieldset className="stack" disabled={busy}>
        {children}
        <label>
          {code && "Name"}
          <input
            aria-label="Name"
            placeholder="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          {code && "Notes"}
          <textarea
            aria-label="Notes"
            placeholder="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        <ColorPicker current={color} onChange={setColor} />
        {error && <span role="alert">Please try again</span>}
        {code ? (
          <div className="row pair">
            <button type="button" onClick={reset} className="btn outline">
              <IconReload size={20} />
              Reset
            </button>
            <button className="btn" disabled={!valid}>
              Update
              <IconCloudUpload size={20} />
            </button>
          </div>
        ) : (
          <button className="btn" disabled={!valid}>
            Save Code
          </button>
        )}
      </fieldset>
    </form>
  );
}
