import {
  IconArrowsMaximize,
  IconChevronDown,
  IconExternalLink,
  IconPencil,
  IconTrash,
} from "@tabler/icons-react";
import type { Code } from "../../data";
import { ColorMap } from "../utility/Constants";
import { webUrl } from "../utility/webUrl";
import { CopyButton } from "../CopyButton";
import styles from "./CodeCard.module.css";
interface Props {
  code: Code;
  index: number;
  expanded: boolean;
  toggle: () => void;
  open: (action: "edit" | "delete" | "view") => void;
}
export function CodeCard({ code, index, expanded, toggle, open }: Props) {
  const url = webUrl(code.link);
  return (
    <article
      className={styles.item}
      data-active={expanded}
      style={{ animationDelay: Math.min(index, 6) * 100 + "ms" }}
    >
      <button
        className={styles.control}
        aria-expanded={expanded}
        onClick={toggle}
      >
        <span className="swatch" style={{ background: ColorMap[code.color] }} />
        {code.name}
        <IconChevronDown size={16} />
      </button>
      {expanded && (
        <div className={styles.panel}>
          <div className="row pair">
            <CopyButton small value={code.link} />
            {url && (
              <a
                className="btn outline"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open
                <IconExternalLink size={15} />
              </a>
            )}
          </div>
          <div className="divider">notes</div>
          <div>{code.notes}</div>
          <div className="row">
            <button aria-label="View code" onClick={() => open("view")}>
              <IconArrowsMaximize />
            </button>
            <button aria-label="Edit code" onClick={() => open("edit")}>
              <IconPencil />
            </button>
            <button
              aria-label="Delete code"
              className="danger"
              onClick={() => open("delete")}
            >
              <IconTrash />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
