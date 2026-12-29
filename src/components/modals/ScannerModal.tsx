import { useRef, useEffect, useState } from "react";
import { IconMinus, IconPlus, IconX } from "@tabler/icons-react";
import { Scan } from "../utility/Scan";
import { Dialog } from "../Dialog";
import styles from "../cards/Scanner.module.css";

export function ScannerModal({
  close,
  onRead,
}: {
  close: () => void;
  onRead: (value: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const start = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (!active) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = mediaStream;
        video.srcObject = stream;
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!active) return;
        const scanner = new Html5Qrcode("camera-reader");

        const scan = async () => {
          if (!active) return;
          if (video.videoWidth && video.videoHeight) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext("2d");
            if (context) {
              context.drawImage(video, 0, 0);
              const blob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob(resolve, "image/jpeg"),
              );
              if (active && blob) {
                try {
                  const file = new File([blob], "frame.jpg", {
                    type: blob.type,
                  });
                  const result = await scanner.scanFileV2(file, false);
                  if (active && result.decodedText) {
                    onRead(result.decodedText);
                    return;
                  }
                } catch {
                  // A frame may contain no readable QR code.
                }
              }
            }
          }
          if (active) timer = setTimeout(scan, 100);
        };

        timer = setTimeout(scan, 100);
      } catch {
        stream?.getTracks().forEach((track) => track.stop());
        if (active) setError(true);
      }
    };

    void start();

    return () => {
      active = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    };
  }, [onRead]);
  return (
    <Dialog label="Scan" className={styles.camera} close={close}>
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={{ transform: "scale(" + zoom + ")" }}
      />
      {error ? (
        <span role="alert">
          Camera unavailable. Check camera permissions or upload an image.
        </span>
      ) : (
        <>
          <Scan />
          <div className={"row " + styles.zoom}>
            <IconMinus />
            <input
              type="range"
              aria-label="Zoom"
              min={1}
              max={5}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(e.target.valueAsNumber)}
            />
            <IconPlus />
          </div>
        </>
      )}
      <button
        className={styles.close}
        aria-label="Close camera"
        onClick={close}
      >
        <IconX size={25} />
      </button>
      <canvas ref={canvasRef} hidden />
      <div id="camera-reader" hidden />
    </Dialog>
  );
}
