import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, QrCode } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScanned: (rawText: string) => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({
  open,
  onClose,
  onScanned,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraError, setCameraError] = useState('');
  const [manualText, setManualText] = useState('');

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;

    const startCamera = async () => {
      setCameraError('');
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is not supported in this browser. Paste the link or code below.');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const scanFrame = () => {
          if (cancelled) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v && c && v.readyState === v.HAVE_ENOUGH_DATA) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext('2d');
            if (ctx) {
              ctx.drawImage(v, 0, 0, c.width, c.height);
              const imgData = ctx.getImageData(0, 0, c.width, c.height);
              const decoded = jsQR(imgData.data, imgData.width, imgData.height);
              if (decoded?.data) {
                onScanned(decoded.data);
                onClose();
                return;
              }
            }
          }
          rafId = requestAnimationFrame(scanFrame);
        };
        rafId = requestAnimationFrame(scanFrame);
      } catch {
        setCameraError('Could not open camera. Allow camera permission or paste the invite link below.');
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [open, onClose, onScanned]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Scan Roommate QR"
      subtitle="Point your camera at the invite QR code"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {cameraError ? (
          <div
            className="card"
            style={{
              padding: 16,
              textAlign: 'center',
              background: 'var(--pending-bg)',
              color: 'var(--pending-text)',
            }}
          >
            <Camera size={24} style={{ margin: '0 auto 6px' }} />
            <div style={{ fontSize: 13, fontWeight: 700 }}>{cameraError}</div>
          </div>
        ) : (
          <div
            style={{
              position: 'relative',
              borderRadius: 20,
              overflow: 'hidden',
              background: '#141416',
              aspectRatio: '1 / 1',
              maxHeight: 260,
              margin: '0 auto',
              width: '100%',
            }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            <div
              style={{
                position: 'absolute',
                inset: 28,
                border: '3px solid #FFD447',
                borderRadius: 18,
                pointerEvents: 'none',
              }}
            />
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualText.trim()) return;
            onScanned(manualText.trim());
            setManualText('');
            onClose();
          }}
          style={{ display: 'flex', gap: 6 }}
        >
          <input
            type="text"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="Or paste invite link / QR token"
            aria-label="Paste invite link or QR token"
            style={{
              flex: 1,
              minHeight: 44,
              padding: '0 12px',
              borderRadius: 12,
              border: '1.5px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontSize: 13.5,
            }}
          />
          <button type="submit" className="btn-sm-pill btn-primary">
            <QrCode size={15} /> Use
          </button>
        </form>
      </div>
    </BottomSheet>
  );
};
