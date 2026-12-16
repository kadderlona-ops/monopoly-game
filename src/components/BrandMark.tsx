import React from 'react';

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="3"
      y="3"
      width="34"
      height="34"
      rx="9"
      className="fill-[#10172A] stroke-[#F4C76B]"
      strokeWidth="2"
    />
    <path
      d="M11 27V13L20 21L29 13V27"
      stroke="#F4C76B"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="20" cy="11.5" r="2.2" fill="#3987FF" />
  </svg>
);
