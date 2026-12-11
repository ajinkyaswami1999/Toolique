import React from 'react';

interface LogoProps {
  className?: string;
  iconSize?: string;
  showTagline?: boolean;
  taglineColor?: string;
  variant?: 'full' | 'icon-only';
}

export const TooliqueIcon: React.FC<{ className?: string; color?: string }> = ({ 
  className = "w-8 h-8", 
  color 
}) => {
  return (
    <svg 
      viewBox="0 0 512 512" 
      fill="none" 
      className={className} 
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Toolique Icon"
    >
      <path 
        fill={color || "currentColor"} 
        fillRule="evenodd" 
        clipRule="evenodd" 
        d="M 256 104 L 336 76 L 448 136 L 396 164 L 376 200 L 396 236 L 448 264 L 320 264 L 320 344 L 340 376 L 256 448 L 172 376 L 192 344 L 192 264 L 64 264 L 116 236 L 136 200 L 116 164 L 64 136 L 176 76 Z M 242 184 L 256 164 L 270 184 L 270 344 L 242 344 Z M 256 348 L 288 366 L 288 404 L 256 422 L 224 404 L 224 366 Z"
      />
    </svg>
  );
};

const SantaHatBadge: React.FC = () => (
  <svg
    viewBox="0 0 36 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="hidden christmas:block absolute -top-2.5 -left-2 w-6 h-5 -rotate-14 pointer-events-none drop-shadow-xs"
  >
    {/* Hat body */}
    <path
      d="M6 20C7.5 10.5 15 4 24.5 5.5C27.5 6 29.5 8 30.5 10.5C26 9.5 22.5 11.5 21.5 14.5L23.5 20H6Z"
      fill="#DC2626"
    />
    {/* Shading fold */}
    <path
      d="M15 7.5C19.5 6 24.5 6.8 28 9.2C24.5 9.2 21.5 11.2 20.5 14.2L15 7.5Z"
      fill="#B91C1C"
    />
    {/* Fluffy white trim */}
    <rect x="3.5" y="18.5" width="22" height="5.5" rx="2.75" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="0.7" />
    {/* Pom-pom */}
    <circle cx="30.5" cy="11.5" r="3.2" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="0.7" />
  </svg>
);

export const TooliqueLogo: React.FC<LogoProps> = ({
  className = "",
  iconSize = "w-9 h-9",
  showTagline = false,
  variant = 'full'
}) => {
  if (variant === 'icon-only') {
    return (
      <span className="relative inline-flex items-center justify-center">
        <TooliqueIcon className={`${iconSize} text-[#0B3A68] dark:text-indigo-400 christmas:text-red-700 christmas:dark:text-emerald-400 ${className}`} />
        <SantaHatBadge />
      </span>
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <span className="relative inline-flex items-center justify-center shrink-0">
        <TooliqueIcon className={`${iconSize} text-[#0B3A68] dark:text-indigo-400 christmas:text-red-700 christmas:dark:text-emerald-400 transition-transform duration-300 group-hover:scale-105`} />
        <SantaHatBadge />
      </span>
      <div className="flex flex-col justify-center">
        <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B3A68] dark:text-white font-['Exo_2',sans-serif] leading-none">
          toolique
        </span>
        {showTagline && (
          <span className="text-[8px] sm:text-[9.5px] font-bold tracking-[0.22em] text-[#8A99AC] dark:text-zinc-400 uppercase mt-1 leading-none">
            THE SMART UTILITY SUITE
          </span>
        )}
      </div>
    </div>
  );
};

export default TooliqueLogo;
