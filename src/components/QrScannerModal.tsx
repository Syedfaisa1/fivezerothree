import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, ImagePlus, QrCode, RefreshCw } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScanned: (rawText: string) => void;
}

/**
 * Decodes a QR code from a user-selected image file using jsQR.
 */
function decodeQrFromFile(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const decoded = jsQR(imageData.data, w, h);
        resolve(decoded?.data || null);
      };
      img.onerror = () => resolve(null);
      img.src = String(reader.result || '');
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({
  open,
  onClose,
  onScanned,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onCloseRef = useRef(onClose);
  const onScannedRef = useRef(onScanned);
  onCloseRef.current = onClose;
  onScannedRef.current = onScanned;

  const [cameraError, setCameraError] = useState('');
  const [imageError, setImageError] = useState('');
  const [manualText, setManualText] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;

    const startCamera = async () => {
      setCameraError('');
      setImageError('');

      if (!window.isSecureContext) {
        setCameraError('Camera requires HTTPS. Upload a QR screenshot or paste the invite link below.');
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is unavailable here. Upload a QR screenshot or paste the link below.');
        return;
      }

      try {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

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
          if (v && c && v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext('2d');
            if (ctx) {
              ctx.drawImage(v, 0, 0, c.width, c.height);
              const imgData = ctx.getImageData(0, 0, c.width, c.height);
              const decoded = jsQR(imgData.data, imgData.width, imgData.height);
              if (decoded?.data) {
                onScannedRef.current(decoded.data);
                onCloseRef.current();
                return;
              }
            }
          }
          rafId = requestAnimationFrame(scanFrame);
        };
        rafId = requestAnimationFrame(scanFrame);
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission was blocked. Allow Camera in browser/site settings and tap Retry, or upload a QR screenshot below.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError('No camera detected. Upload a QR screenshot or paste the invite link below.');
        } else {
          setCameraError('Could not open camera. Allow camera permission and tap Retry, or upload a QR image below.');
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [open, retryKey]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const decoded = await decodeQrFromFile(file);
    if (!decoded) {
      setImageError('No QR code found in that image. Try a clearer screenshot.');
      return;
    }
    onScannedRef.current(decoded);
    onCloseRef.current();
  };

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
              padding: 14,
              textAlign: 'center',
              background: 'var(--pending-bg)',
              color: 'var(--pending-text)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Camera size={24} />
            <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.4 }}>{cameraError}</div>
            <button
              type="button"
              className="btn-sm-pill"
              onClick={() => setRetryKey((k) => k + 1)}
              style={{ background: '#141416', color: '#FFFFFF' }}
            >
              <RefreshCw size={14} /> Retry Camera
            </button>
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
              autoPlay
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

        {/* Upload QR Screenshot / Image Fallback */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
        <button
          type="button"
          className="btn-sm-pill btn-secondary"
          onClick={() => fileInputRef.current?.click()}
          style={{ width: '100%' }}
        >
          <ImagePlus size={16} /> Upload QR Image / Screenshot
        </button>

        {imageError && (
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--owe-text)', textAlign: 'center' }}>
            {imageError}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualText.trim()) return;
            onScannedRef.current(manualText.trim());
            setManualText('');
            onCloseRef.current();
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
