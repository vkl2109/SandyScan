import { useRef, useState } from "react";
import { IconCamera, IconRefreshDot, IconUpload } from "@tabler/icons-react";
import { ScannerModal } from "../modals/ScannerModal";
import { GenerateModal } from "../modals/GenerateModal";
import styles from "./Scanner.module.css";

export function QRScannerCard({
  onRead,
  collapse,
}: {
  onRead: (value: string) => void;
  collapse: () => void;
}) {
  const [mode, setMode] = useState<"scan" | "generate">();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const close = () => setMode(undefined);
  async function upload(file: File) {
    setBusy(true);
    setFailed(false);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (!input.current) return;
      const result = await new Html5Qrcode("file-reader").scanFileV2(
        file,
        false,
      );
      if (input.current) onRead(result.decodedText);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={"card stack " + styles.options}>
      <button
        className={"btn outline " + styles.scan}
        disabled={busy}
        onClick={() => setMode("scan")}
      >
        <IconCamera size={75} />
        <span>Scan</span>
      </button>
      <div className="divider">or</div>
      <input
        type="file"
        ref={input}
        hidden
        accept="image/png,image/jpeg"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(file);
        }}
      />
      <button
        className="btn xl outline"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <IconUpload />
        Upload
      </button>
      {failed && <span role="alert">Code Not Found</span>}
      <button
        className="btn xl"
        disabled={busy}
        onClick={() => setMode("generate")}
      >
        <IconRefreshDot />
        Generate
      </button>
      <button
        className={styles.collapse}
        aria-label="Close scanner options"
        onClick={collapse}
      />
      <div id="file-reader" hidden />
      {mode === "scan" && <ScannerModal close={close} onRead={onRead} />}
      {mode === "generate" && <GenerateModal close={close} onRead={onRead} />}
    </section>
  );
}
