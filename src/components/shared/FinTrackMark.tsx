import React from 'react';
import { cn } from '../../utils/cn';

export const FinTrackMark: React.FC<{ className?: string; light?: boolean }> = ({
  className,
  light = false,
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={cn('h-8 w-8 shrink-0', className)}
    aria-hidden="true"
  >
    <rect
      x="1.5"
      y="1.5"
      width="33"
      height="33"
      rx="9"
      fill={light ? '#F6F0E5' : '#173B35'}
      stroke="#B69A68"
      strokeWidth="1.25"
    />
    {/* Minimalist fintech ascending bars inside subtle architectural arch frame */}
    <path
      d="M9.5 25.5H26.5"
      stroke="#B69A68"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <rect
      x="11"
      y="18.5"
      width="3.2"
      height="5.5"
      rx="1"
      fill={light ? '#173B35' : '#EAE4D7'}
    />
    <rect
      x="16.4"
      y="14"
      width="3.2"
      height="10"
      rx="1"
      fill={light ? '#25345A' : '#B69A68'}
    />
    <rect
      x="21.8"
      y="9.5"
      width="3.2"
      height="14.5"
      rx="1"
      fill="#D18A36"
    />
    <path
      d="M11 14.5L18 10L23.5 8"
      stroke={light ? '#A64F3C' : '#F6F0E5'}
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
