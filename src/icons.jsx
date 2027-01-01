import React from "react";

export function BrandLogo() {
  return (
    <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 5 34 12.500 20 20 6 12.500Z" fill="#2f55d4" />
      <path d="M6 19.500 20 27l14-7.500-4.500-2.500L20 22l-9.500-5Z" fill="#6f8bea" />
      <path d="M6 26.500 20 34l14-7.500-4.500-2.500L20 29l-9.500-5Z" fill="#0d0d0f" />
    </svg>
  );
}

const TAB_PATHS = {
  overview: <path d="M10.700 2.900a2 2 0 0 1 2.600 0l7 6A2 2 0 0 1 21 10.400V19a2.500 2.500 0 0 1-2.500 2.500H15V16a1.500 1.500 0 0 0-1.500-1.500h-3A1.500 1.500 0 0 0 9 16v5.500H5.500A2.500 2.500 0 0 1 3 19v-8.600a2 2 0 0 1 .7-1.500Z" />,
  tenders: <path fillRule="evenodd" d="M7 2h6.200v4.800A2.700 2.700 0 0 0 15.900 9.500H20V19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Zm8 .3 4.800 5.200h-3.900a.9.9 0 0 1-.9-.9ZM8.500 12a1 1 0 0 0 0 2h7a1 1 0 0 0 0-2Zm0 4a1 1 0 0 0 0 2h4a1 1 0 0 0 0-2Z" />,
  debt: <path fillRule="evenodd" d="M5 4.500h14a3 3 0 0 1 3 3V8.500H2V7.500a3 3 0 0 1 3-3ZM2 11h20v5.500a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Zm4 3.800a1 1 0 0 0 0 2h4a1 1 0 0 0 0-2Z" />,
  profile: <path d="M12 2.200a4.900 4.900 0 1 1 0 9.800 4.900 4.900 0 0 1 0-9.800ZM12 13.800c5 0 8.800 2.700 8.800 5.900 0 1.300-1 2.100-2.300 2.100h-13c-1.300 0-2.300-.8-2.300-2.100 0-3.200 3.800-5.900 8.800-5.900Z" />
};

export const TabIcon = ({ id }) => (
  <svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden="true">{TAB_PATHS[id]}</svg>
);

export const AddIcon = () => (
  <svg viewBox="0 0 26 26" width="27" height="27" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
    <path d="M1.500 8.500V6A4.500 4.500 0 0 1 6 1.500h2.500M17.500 1.500H20A4.500 4.500 0 0 1 24.500 6v2.500M24.500 17.500V20a4.500 4.500 0 0 1-4.500 4.500h-2.500M8.500 24.500H6A4.500 4.500 0 0 1 1.500 20v-2.500" strokeWidth="2" />
    <path d="M13 8v10M8 13h10" strokeWidth="3.200" />
  </svg>
);

export const MoreIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    {[5, 12, 19].flatMap((y) => [5, 12, 19].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" />))}
  </svg>
);

export const Chevron = () => (
  <svg className="acc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);
