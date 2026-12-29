import { useEffect, useState } from "react";
import { IconCheck, IconCopy } from "@tabler/icons-react";
export function CopyButton({
  value,
  small = false,
}: {
  value: string;
  small?: boolean;
}) {
  const [label, setLabel] = useState("Copy");
  useEffect(() => {
    if (label === "Copy") return;
    const timer = setTimeout(() => setLabel("Copy"), 2000);
    return () => clearTimeout(timer);
  }, [label]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setLabel("Copied");
    } catch {
      setLabel("Copy failed");
    }
  }
  const Icon = label === "Copied" ? IconCheck : IconCopy;
  return (
    <button
      type="button"
      className={label === "Copied" ? "btn copied" : "btn"}
      onClick={copy}
    >
      <Icon size={small ? 15 : 24} />
      {label}
    </button>
  );
}
