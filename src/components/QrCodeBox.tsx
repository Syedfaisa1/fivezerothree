import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeBoxProps {
  value: string;
  size?: number;
  label?: string;
}

export async function downloadQrPng(value: string, filename: string): Promise<void> {
  if (!value) return;
  const url = await QRCode.toDataURL(value, {
    width: 640,
    margin: 3,
    color: {
      dark: '#141416',
      light: '#FFFFFF',
    },
  });
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const QrCodeBox: React.FC<QrCodeBoxProps> = ({
  value,
  size = 200,
  label = 'Room invite QR code',
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#141416',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div
      style={{
        width: size + 20,
        height: size + 20,
        padding: 10,
        borderRadius: 20,
        background: '#FFFFFF',
        border: '1.5px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto',
      }}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={label}
          width={size}
          height={size}
          style={{ display: 'block', borderRadius: 10 }}
        />
      ) : (
        <div className="skeleton" style={{ width: size, height: size }} />
      )}
    </div>
  );
};
