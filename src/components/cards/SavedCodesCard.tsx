import { useState } from "react";
import { IconSearch } from "@tabler/icons-react";
import type { Code } from "../../data";
import { useCodes } from "../../hooks/useCodes";
import { ColorPicker } from "../utility/ColorPicker";
import { CodeCard } from "./CodeCard";
import { EditModal } from "../modals/EditModal";
import { DeleteModal } from "../modals/DeleteModal";
import { ViewCodeModal } from "../modals/ViewCodeModal";
import styles from "./CodeCard.module.css";

export function SavedCodesCard({
  uid,
  notify,
}: {
  uid: string;
  notify: (message: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [color, setColor] = useState<Code["color"] | "">("");
  const [active, setActive] = useState("");
  const [dialog, setDialog] = useState<{
    kind: "edit" | "view" | "delete";
    id: string;
  }>();
  const { data, isError, isLoading, refetch } = useCodes(uid);
  const filtered = isError
    ? []
    : (data ?? []).filter((c) =>
        color
          ? c.color === color
          : c.name.toLowerCase().startsWith(search.toLowerCase()),
      );
  const selected = !isError && data?.find((c) => c.id === dialog?.id);
  const close = () => setDialog(undefined);
  return (
    <section className="card stack" aria-label="Saved codes">
      <label className={styles.search}>
        <IconSearch />
        <input
          placeholder="search"
          aria-label="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      {!uid ? (
        <em>Sign In for your codes...</em>
      ) : (
        <>
          <ColorPicker current={color} onChange={setColor} />
          {isLoading && <span role="status">Loading codes…</span>}
          {isError && (
            <button onClick={() => void refetch()}>Retry loading codes</button>
          )}
          {!isLoading && !isError && !filtered.length && (
            <span>No codes found</span>
          )}
          <div className={styles.list}>
            {filtered.map((code, index) => (
              <CodeCard
                key={code.id}
                code={code}
                index={index}
                expanded={active === code.id}
                toggle={() => setActive(active === code.id ? "" : code.id)}
                open={(kind) => setDialog({ kind, id: code.id })}
              />
            ))}
          </div>
          {selected && dialog?.kind === "edit" && (
            <EditModal
              uid={uid}
              code={selected}
              close={close}
              notify={notify}
            />
          )}
          {selected && dialog?.kind === "delete" && (
            <DeleteModal
              uid={uid}
              code={selected}
              close={close}
              notify={notify}
            />
          )}
          {selected && dialog?.kind === "view" && (
            <ViewCodeModal
              link={selected.link}
              name={selected.name}
              close={close}
            />
          )}
        </>
      )}
    </section>
  );
}
