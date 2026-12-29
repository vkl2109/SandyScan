import { useState, useRef } from "react";
import { IconDownload, IconShare2 } from "@tabler/icons-react";
import QRCode from "react-qr-code";
import { Dialog } from "../Dialog";
import { webUrl } from "../utility/webUrl";
export function ViewCodeModal({
  link,
  name,
  close,
}: {
  link: string;
  name: string;
  close: () => void;
}) {
  const qr = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  async function share() {
    const url = webUrl(link);
    try {
      await navigator.share({
        title: name,
        ...(url ? { url } : { text: link }),
      });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setError("Sharing Unavailable");
    }
  }
  async function download() {
    if (!qr.current) return;
    try {
      const { toPng } = await import("html-to-image");
      const a = document.createElement("a");
      a.href = await toPng(qr.current, { backgroundColor: "white" });
      a.download = "qr-code.png";
      a.click();
    } catch {
      setError("Download Failure");
    }
  }
  return (
    <Dialog label={name} close={close} className="view">
      <div ref={qr} className="qr">
        <QRCode className="qr" value={link} />
      </div>
      {error && <span role="alert">{error}</span>}
      <div className="row pair">
        <button className="btn" onClick={share}>
          <IconShare2 />
          Share
        </button>
        <button className="btn" onClick={download}>
          Save
          <IconDownload />
        </button>
      </div>
    </Dialog>
  );
}
