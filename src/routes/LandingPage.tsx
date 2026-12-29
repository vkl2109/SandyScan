import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { IconPlus, IconX } from "@tabler/icons-react";
import { QRScannerCard } from "../components/cards/QRScannerCard";
import { SavedCodesCard } from "../components/cards/SavedCodesCard";
import { QRFormCard } from "../components/cards/QRFormCard";

export function LandingPage() {
  const uid = useOutletContext<string>();
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState("");
  const [notice, notify] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <div className="stack page">
      {link ? (
        <QRFormCard
          uid={uid}
          link={link}
          clear={() => setLink("")}
          notify={notify}
        />
      ) : open ? (
        <QRScannerCard onRead={setLink} collapse={() => setOpen(false)} />
      ) : (
        <button className="btn xl add" onClick={() => setOpen(true)}>
          <IconPlus />
          Add Code
        </button>
      )}
      <SavedCodesCard uid={uid} notify={notify} />
      {notice && (
        <div className="row notice" role="status">
          <div>
            <b>Success</b>
            <br />
            {notice}
          </div>
          <button aria-label="Dismiss" onClick={() => notify("")}>
            <IconX size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
