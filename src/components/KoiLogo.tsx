import React from "react";

export function KoiLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 108 108"
      width={size}
      height={size}
      className="block shrink-0 rounded-[26%]"
      aria-label="Koi Logo"
    >
      <rect width="108" height="108" rx="24" fill="#131110" />
      <circle cx="54" cy="54" r="36" fill="rgba(255,94,58,0.16)" />
      <polygon points="44,30 57,30 50,35" fill="#FF734D" />
      <polygon points="57,49 65,45 58,59" fill="#E64022" />
      <polygon points="69,30 80,35 67,38" fill="#FF855E" />
      <polygon points="80,35 74,43 67,38" fill="#FF5D38" />
      <polygon points="67,38 74,43 62,48" fill="#E03B1F" />
      <polygon points="57,30 69,30 67,38" fill="#FFA17D" />
      <polygon points="57,30 67,38 56,42" fill="#FF7852" />
      <polygon points="57,30 56,42 46,37" fill="#FF926B" />
      <polygon points="56,42 67,38 62,48" fill="#FF6640" />
      <polygon points="46,37 56,42 48,48" fill="#FF7C56" />
      <polygon points="46,37 48,48 39,46" fill="#FF9A75" />
      <polygon points="39,46 48,48 44,56" fill="#FF6842" />
      <polygon points="35,56 44,56 41,65" fill="#D9361C" />
      <polygon points="36,66 41,65 44,75" fill="#FF6640" />
      <polygon points="41,65 51,73 44,75" fill="#FF845C" />
      <polygon points="36,66 44,75 40,83" fill="#E63F22" />
    </svg>
  );
}
