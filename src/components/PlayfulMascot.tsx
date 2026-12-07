import React from 'react';

/**
 * Playful geometric blob characters inspired by modern bento & sticker UIs.
 */
export const MascotTrio: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <div
    style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}
    aria-hidden="true"
  >
    {/* Orange cloud buddy */}
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <path
        d="M18 18C22 10 32 10 35 16C40 10 51 13 51 23C58 27 56 39 49 43C48 52 38 55 32 51C25 56 14 52 14 43C7 38 8 24 18 18Z"
        fill="#FF6B35"
      />
      <path d="M23 30C24 27 27 27 28 30" stroke="#141416" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M36 30C37 27 40 27 41 30" stroke="#141416" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M28 36C30 39 34 39 36 36" stroke="#141416" strokeWidth="2.6" strokeLinecap="round" />
    </svg>

    {/* Lavender clover buddy */}
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <rect x="10" y="14" width="24" height="24" rx="12" fill="#8B7CF6" />
      <rect x="30" y="14" width="24" height="24" rx="12" fill="#8B7CF6" />
      <rect x="10" y="30" width="24" height="24" rx="12" fill="#8B7CF6" />
      <rect x="30" y="30" width="24" height="24" rx="12" fill="#8B7CF6" />
      <circle cx="25" cy="31" r="2.6" fill="#141416" />
      <circle cx="39" cy="31" r="2.6" fill="#141416" />
      <path d="M29 36C31 38 33 38 35 36" stroke="#141416" strokeWidth="2.5" strokeLinecap="round" />
    </svg>

    {/* Sunny starburst buddy */}
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <circle cx="32" cy="32" r="21" fill="#FFD447" />
      <circle cx="32" cy="11" r="5" fill="#FFD447" />
      <circle cx="32" cy="53" r="5" fill="#FFD447" />
      <circle cx="11" cy="32" r="5" fill="#FFD447" />
      <circle cx="53" cy="32" r="5" fill="#FFD447" />
      <circle cx="17" cy="17" r="5" fill="#FFD447" />
      <circle cx="47" cy="17" r="5" fill="#FFD447" />
      <circle cx="17" cy="47" r="5" fill="#FFD447" />
      <circle cx="47" cy="47" r="5" fill="#FFD447" />
      <path d="M21 29L25 32L21 35" stroke="#141416" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M43 29L39 32L43 35" stroke="#141416" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28 38C30 40 34 40 36 38" stroke="#141416" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  </div>
);

export const PeekingEyesMascot: React.FC<{ width?: number }> = ({ width = 126 }) => (
  <svg
    width={width}
    height={Math.round(width * 0.56)}
    viewBox="0 0 160 90"
    fill="none"
    aria-hidden="true"
  >
    <path d="M10 90C10 42 42 8 80 8C118 8 150 42 150 90H10Z" fill="#FF6B35" />
    <ellipse cx="58" cy="58" rx="19" ry="23" fill="#FFFFFF" />
    <ellipse cx="102" cy="58" rx="19" ry="23" fill="#FFFFFF" />
    <circle cx="54" cy="58" r="10.5" fill="#141416" />
    <circle cx="98" cy="58" r="10.5" fill="#141416" />
    <circle cx="50" cy="53" r="3.5" fill="#FFFFFF" />
    <circle cx="94" cy="53" r="3.5" fill="#FFFFFF" />
  </svg>
);

export const MintStickerMascot: React.FC<{ size?: number }> = ({ size = 56 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <rect x="8" y="10" width="48" height="44" rx="18" fill="#A7F3B5" />
    <circle cx="24" cy="29" r="3.2" fill="#141416" />
    <circle cx="40" cy="29" r="3.2" fill="#141416" />
    <path d="M26 38C29 42 35 42 38 38" stroke="#141416" strokeWidth="3" strokeLinecap="round" />
    <circle cx="18" cy="34" r="3" fill="#FF8A80" fillOpacity="0.55" />
    <circle cx="46" cy="34" r="3" fill="#FF8A80" fillOpacity="0.55" />
  </svg>
);
