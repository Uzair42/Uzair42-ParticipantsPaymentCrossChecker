import React from 'react';

const BuildingIcon = ({ size = 64, className = '', ...props }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      {...props}
    >
      {/* Side Wings Roofs */}
      <path d="M10,110 L10,70 L30,60 L30,110 Z" fill="#A45D46" />
      <path d="M110,110 L110,70 L90,60 L90,110 Z" fill="#A45D46" />

      {/* Side Wing Front Walls */}
      <rect x="10" y="70" width="20" height="40" fill="#C27A62" />
      <rect x="90" y="70" width="20" height="40" fill="#C27A62" />

      {/* Side Pointed Arches */}
      <path d="M14,110 L14,85 Q20,70 26,85 L26,110 Z" fill="#3E2723" />
      <path d="M94,110 L94,85 Q100,70 106,85 L106,110 Z" fill="#3E2723" />

      {/* Center Building Base */}
      <rect x="30" y="60" width="60" height="50" fill="#C27A62" />

      {/* Center Gable/Roof */}
      <polygon points="30,60 60,30 90,60" fill="#A45D46" />

      {/* Clock/Top Emblem */}
      <circle cx="60" cy="45" r="5" fill="#3E2723" />
      <circle cx="60" cy="45" r="3" fill="#EFEBE9" />

      {/* Three Upper Windows */}
      <rect x="42" y="65" width="8" height="12" rx="1" fill="#4E342E" />
      <rect x="56" y="65" width="8" height="12" rx="1" fill="#4E342E" />
      <rect x="70" y="65" width="8" height="12" rx="1" fill="#4E342E" />

      {/* Main Center Archway */}
      <path d="M46,110 L46,90 A14,14 0 0,1 74,90 L74,110 Z" fill="#212121" />

      {/* Left Flag Pole & Flag */}
      <line x1="32" y1="65" x2="28" y2="30" stroke="#757575" strokeWidth="2" />
      <polygon points="28,30 15,35 27,40" fill="#35e55e" />

      {/* Right Flag Pole & Flag (Pakistan) */}
      <line x1="88" y1="65" x2="92" y2="30" stroke="#757575" strokeWidth="2" />
      <polygon points="92,30 105,35 93,40" fill="#2E7D32" />
      <polygon points="92,30 96,31.5 93,40" fill="#FFFFFF" />

      {/* Potted Plants on the ground */}
      <circle cx="20" cy="108" r="3" fill="#1B5E20" />
      <rect x="18" y="108" width="4" height="2" fill="#5D4037" />
      
      <circle cx="100" cy="108" r="3" fill="#1B5E20" />
      <rect x="98" y="108" width="4" height="2" fill="#5D4037" />
      
      <circle cx="40" cy="108" r="3" fill="#1B5E20" />
      <rect x="38" y="108" width="4" height="2" fill="#5D4037" />
      
      <circle cx="80" cy="108" r="3" fill="#1B5E20" />
      <rect x="78" y="108" width="4" height="2" fill="#5D4037" />
    </svg>
  );
};

export default BuildingIcon;