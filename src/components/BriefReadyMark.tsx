import React from 'react';

export function BriefReadyMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12.2 4.3C13 2.9 15 2.9 15.8 4.3L19.1 10.1L14 13.1L8.9 10.1L12.2 4.3Z"
        fill="#B9B4A9"
      />
      <path
        d="M7.6 12.4L12.7 15.4L9.4 21.2C8.6 22.6 6.6 22.6 5.8 21.2L3.5 17.2C2.7 15.8 3.7 14 5.3 14L7.6 12.4Z"
        fill="#9B968C"
      />
      <path
        d="M20.4 12.4L22.7 14C24.3 14 25.3 15.8 24.5 17.2L22.2 21.2C21.4 22.6 19.4 22.6 18.6 21.2L15.3 15.4L20.4 12.4Z"
        fill="#D2CDC2"
      />
    </svg>
  );
}
