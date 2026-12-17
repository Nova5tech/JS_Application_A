import React from 'react';

interface AppLogoProps {
  size?: number;
  className?: string;
}

/**
 * Original JS Brand Hexagonal Logo (derived from docs/ui-references/Logo3.pdf)
 * Preserves the #087A40 green hexagon, inner white hexagonal border, and bold white JS lettering.
 */
export const AppLogo: React.FC<AppLogoProps> = ({ size = 36, className = '' }) => {
  const height = Math.round(size * 1.1);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 132"
      width={size}
      height={height}
      fill="none"
      aria-label="JS QuarryBooks Logo"
      className={`shrink-0 ${className}`}
    >
      <polygon points="60,2 115,34 115,98 60,130 5,98 5,34" fill="#087A40" />
      <polygon
        points="60,10 108,38 108,94 60,122 12,94 12,38"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      <text
        x="60"
        y="79"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="'DM Sans Variable', 'DM Sans', Arial, sans-serif"
        fontWeight="800"
        fontSize="44"
        letterSpacing="-1"
      >
        JS
      </text>
    </svg>
  );
};

export default AppLogo;
