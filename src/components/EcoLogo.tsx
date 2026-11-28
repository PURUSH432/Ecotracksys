import React from 'react';

interface EcoLogoProps {
  className?: string;
}

export const EcoLogo: React.FC<EcoLogoProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" fill="#00652c" />
      <path
        d="M20 9.5C14.201 9.5 9.5 14.201 9.5 20C9.5 25.799 14.201 30.5 20 30.5C24.85 30.5 28.932 27.211 30.136 22.732"
        stroke="#6cf8bb"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M27.5 10.5L30.5 13.5L26.5 15.5"
        stroke="#6cf8bb"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 23.5C15.5 18.2 19.3 14.5 25.5 14.5C25.5 20.5 21.8 24.5 16.5 24.5"
        fill="#95f8a7"
        fillOpacity="0.92"
      />
      <path
        d="M15.5 24.5L21 19"
        stroke="#00652c"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
};
