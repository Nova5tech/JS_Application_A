import React from 'react';
import defaultQuarryPhoto from '../../assets/images/quarry-crusher-sidebar.jpg';

export interface QuarryBrandVisualProps {
  imageSrc?: string;
  className?: string;
}

/**
 * QuarryBooks — Compact Seamless Quarry Photograph Section
 *
 * Positioned in the lower sidebar section directly above the Super Administrator profile footer.
 * Sits in normal flex document flow below the scrollable navigation, completely eliminating any overlap.
 *
 * Requirements:
 * 1. Height: 175px (within the approved 160–190px range)
 * 2. Positioned at bottom of sidebar, directly above Super Admin footer
 * 3. Never overlaps navigation items (Outstanding, GST & Reports, Administration)
 * 4. Seamless charcoal-to-photograph gradient effect (#191919 fade)
 * 5. Full-width without visible border, card, or rounded container
 * 6. Proper image cropping using object-cover and object-bottom
 * 7. All navigation text and icons remain clearly visible with high contrast
 */
export const QuarryBrandVisual: React.FC<QuarryBrandVisualProps> = ({
  imageSrc,
  className = ''
}) => {
  const photoUrl = imageSrc || defaultQuarryPhoto;
  console.log('[QuarryBrandVisual] rendering with photoUrl:', photoUrl ? photoUrl.substring(0, 80) : 'none');

  return (
    <div
      className={`w-full shrink-0 relative overflow-hidden select-none pointer-events-none ${className}`}
      style={{
        height: '175px',
        maxHeight: '175px'
      }}
      aria-hidden="true"
    >
      {/* Authentic High-Resolution Stone Crushing Plant Photograph */}
      <img
        src={photoUrl}
        alt="Stone Crushing Quarry Plant"
        loading="eager"
        className="w-full h-full object-cover object-bottom filter brightness-[0.96] contrast-[1.08]"
        style={{
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 8%, black 22%, black 100%)',
          maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 8%, black 22%, black 100%)'
        }}
      />

      {/* Seamless Multi-Stop Charcoal Gradient Overlay Blending Top Into #191919 */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            linear-gradient(
              to bottom,
              #191919 0%,
              rgba(25, 25, 25, 0.95) 8%,
              rgba(25, 25, 25, 0.35) 24%,
              transparent 45%,
              rgba(25, 25, 25, 0.15) 100%
            ),
            linear-gradient(
              to right,
              rgba(25, 25, 25, 0.30) 0%,
              transparent 12%,
              transparent 88%,
              rgba(25, 25, 25, 0.30) 100%
            )
          `
        }}
      />
    </div>
  );
};

export default QuarryBrandVisual;
