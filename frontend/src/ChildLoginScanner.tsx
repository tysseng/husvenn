import { useEffect, useRef } from "react";
import { BrowserQRCodeReader } from "@zxing/browser";
import { parseChildLoginQr } from "./childLoginQr";
import type { ChildLoginQrData } from "./childLoginQr";
import { Button } from "./ui";

export function ChildLoginScanner({
  onScan,
  onError,
  onCancel,
}: {
  onScan: (data: ChildLoginQrData) => void;
  onError: (message: string) => void;
  onCancel: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const onScanRef = useRef(onScan);
  const onErrorRef = useRef(onError);
  onScanRef.current = onScan;
  onErrorRef.current = onError;

  useEffect(() => {
    let active = true;
    let lastRejectedValue = "";
    let stopScanner: () => void = () => {};
    const reader = new BrowserQRCodeReader();
    void reader.decodeFromConstraints(
      { video: { facingMode: { ideal: "environment" } }, audio: false },
      video.current ?? undefined,
      (result, _error, controls) => {
        stopScanner = () => controls.stop();
        if (!active || !result) return;
        try {
          const contents = result.getText();
          const data = parseChildLoginQr(contents, window.location.origin);
          active = false;
          controls.stop();
          onScanRef.current(data);
        } catch (error) {
          const contents = result.getText();
          if (contents !== lastRejectedValue) {
            lastRejectedValue = contents;
            onErrorRef.current(error instanceof Error ? error.message : "QR-koden kunne ikke leses.");
          }
        }
      },
    ).then((controls) => {
      stopScanner = () => controls.stop();
      if (!active) controls.stop();
    }).catch((error: unknown) => {
      if (active) onErrorRef.current(error instanceof Error ? error.message : "Kameraet kunne ikke startes.");
    });

    return () => {
      active = false;
      stopScanner();
    };
  }, []);

  return (
    <div className="qr-login-scanner">
      <video ref={video} autoPlay muted playsInline />
      <p>Hold kameraet mot QR-koden på foreldreskjermen.</p>
      <Button variant="soft" className="full-button" onClick={onCancel}>Avbryt skanning</Button>
    </div>
  );
}
