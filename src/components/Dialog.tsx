import { useEffect, useRef, type ReactNode } from "react";
export function Dialog({
  label,
  close,
  children,
  className = "",
  busy = false,
}: {
  label: string;
  close: () => void;
  children: ReactNode;
  className?: string;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={className}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
    >
      <div className="stack dialogBody">{children}</div>
    </dialog>
  );
}
