import React from 'react';

interface ArabicAIAvatarProps {
  className?: string;
}

export const ArabicAIAvatar: React.FC<ArabicAIAvatarProps> = ({ className = '' }) => (
  <span
    className={`inline-flex shrink-0 overflow-hidden rounded-full border border-emerald-300/80 bg-emerald-950 shadow-[0_0_16px_rgba(16,185,129,0.55)] ${className}`}
  >
    <svg
      viewBox="0 0 128 128"
      className="h-full w-full"
      role="img"
      aria-label="Arabic AI assistant avatar"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="64" cy="64" r="63" fill="#052e2b" />
      <circle cx="64" cy="64" r="57" fill="#064e3b" stroke="#34d399" strokeWidth="1.5" />

      <path d="M13 109c4-18 17-28 35-33h32c18 5 31 15 35 33v10H13z" fill="#f8fafc" />
      <path d="M51 78h26v19c-6 7-20 7-26 0z" fill="#d9a77d" />
      <path d="M31 43c2-20 15-31 33-31s31 11 33 31l9 52-20 8-7-26H49l-7 26-20-8z" fill="#f8fafc" />

      <path d="M31 42c8-12 18-17 33-17s25 5 33 17l-7 13c-8-7-16-10-26-10s-18 3-26 10z" fill="#ecfdf5" />
      <path d="M32 44 24 83l17 11 8-28-3-21zM96 44l8 39-17 11-8-28 3-21z" fill="#f8fafc" />

      <path d="M43 49c5-7 12-11 21-11s16 4 21 11v22c0 14-9 24-21 24S43 85 43 71z" fill="#d9a77d" />
      <path d="M46 63c3-2 7-2 10 0M72 63c3-2 7-2 10 0" fill="none" stroke="#3b2b25" strokeLinecap="round" strokeWidth="2.5" />
      <circle cx="53" cy="68" r="1.8" fill="#1c1917" />
      <circle cx="75" cy="68" r="1.8" fill="#1c1917" />
      <path d="M64 68v8M57 82c4 4 10 4 14 0" fill="none" stroke="#754c3a" strokeLinecap="round" strokeWidth="2" />

      <path d="M38 43c5-9 14-14 26-14s21 5 26 14" fill="none" stroke="#111827" strokeLinecap="round" strokeWidth="6" />
      <path d="M35 44c7-8 17-12 29-12s22 4 29 12" fill="none" stroke="#27272a" strokeLinecap="round" strokeWidth="3" />

      <path d="m31 53 5 5-5 5-5-5zM35 70l5 5-5 5-5-5zM97 53l-5 5 5 5 5-5zM93 70l-5 5 5 5 5-5z" fill="#059669" />
      <path d="m37 51 3 3-3 3-3-3zM91 51l3 3-3 3-3-3z" fill="#a7f3d0" />

      <path d="m54 96 10 8 10-8 8 4-8 19H54l-8-19z" fill="#ffffff" />
      <path d="m54 96 10 8 10-8M64 104v14" fill="none" stroke="#059669" strokeLinecap="round" strokeWidth="2" />
      <path d="M62 105h4v4h-4z" fill="#047857" />
      <path d="M28 105c8-5 14-8 21-9M100 105c-8-5-14-8-21-9" fill="none" stroke="#d1fae5" strokeLinecap="round" strokeWidth="2" />
    </svg>
  </span>
);
