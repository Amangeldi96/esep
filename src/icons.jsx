import React from "react";

export function BrandLogo() {
  return (
    <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 5 34 12.500 20 20 6 12.500Z" fill="#2f55d4" />
      <path d="M6 19.500 20 27l14-7.500-4.500-2.500L20 22l-9.500-5Z" fill="#6f8bea" />
      <path d="M6 26.500 20 34l14-7.500-4.500-2.500L20 29l-9.500-5Z" className="logo-base" />
    </svg>
  );
}

/** Логотиптин катмарлары картанын фонунда. */
export const HeroMark = () => (
  <svg className="hero-mark" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 5 34 12.500 20 20 6 12.500Z" /><path d="M6 19.500 20 27l14-7.500-4.500-2.500L20 22l-9.500-5Z" /><path d="M6 26.500 20 34l14-7.500-4.500-2.500L20 29l-9.500-5Z" />
  </svg>
);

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
  <svg viewBox="0 0 26 26" width="30" height="30" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
    <path className="plus" d="M13 2.500v21M2.500 13h21" strokeWidth="3.500" />
  </svg>
);

export const Chevron = () => (
  <svg className="acc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const GearIcon = () => (
  <svg viewBox="0 0 24 24" width="25" height="25" fill="currentColor" stroke="currentColor" strokeWidth="1.300" strokeLinejoin="round" aria-hidden="true">
    <path fillRule="evenodd" d="M9.89 4.39L10.21 1.55L13.79 1.55L14.11 4.39L15.89 5.13L18.12 3.34L20.66 5.88L18.87 8.11L19.61 9.89L22.45 10.21L22.45 13.79L19.61 14.11L18.87 15.89L20.66 18.12L18.12 20.66L15.89 18.87L14.11 19.61L13.79 22.45L10.21 22.45L9.89 19.61L8.11 18.87L5.88 20.66L3.34 18.12L5.13 15.89L4.39 14.11L1.55 13.79L1.55 10.21L4.39 9.89L5.13 8.11L3.34 5.88L5.88 3.34L8.11 5.13ZM12 8.400a3.600 3.600 0 1 0 0 7.200 3.600 3.600 0 0 0 0-7.200Z" />
  </svg>
);

export const ExitIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 3.500H7A3.500 3.500 0 0 0 3.500 7v10A3.500 3.500 0 0 0 7 20.500h3M15.500 7.500 20 12l-4.500 4.500M20 12H9.500" />
  </svg>
);

const Line = ({ children }) => (
  <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const MailIcon = () => <Line><rect x="2.500" y="4.500" width="19" height="15" rx="4" /><path d="m3.500 7.500 7 5.200a2.500 2.500 0 0 0 3 0l7-5.200" /></Line>;
export const LockIcon = () => <Line><rect x="4" y="10" width="16" height="11.500" rx="4" /><path d="M7.500 10V7a4.500 4.500 0 0 1 9 0v3M12 14.800v2" /></Line>;
export const PersonIcon = () => <Line><circle cx="12" cy="7.500" r="4.500" /><path d="M3.500 21c.6-4.300 4-6.500 8.500-6.500s7.900 2.200 8.500 6.500" /></Line>;
export const EyeIcon = ({ off }) => (
  <Line>
    <path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
    {off && <path d="m4 3.500 16 17" />}
  </Line>
);
export const CopyIcon = () => <Line><rect x="8.500" y="8.500" width="12.500" height="12.500" rx="3.500" /><path d="M15.500 5.500A2.500 2.500 0 0 0 13 3H6a3 3 0 0 0-3 3v7a2.500 2.500 0 0 0 2.500 2.500" /></Line>;
export const CheckIcon = () => <Line><path d="m4.500 12.500 5 5 10-11" /></Line>;
export const CalendarIcon = () => <Line><rect x="3" y="4.500" width="18" height="16.500" rx="4.500" /><path d="M3.500 10h17M8 2.500v4M16 2.500v4" /></Line>;
export const PlusIcon = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 4v16M4 12h16" /></svg>;
export const BackIcon = () => <Line><path d="m14.500 5-7 7 7 7" /></Line>;
export const PencilIcon = () => <Line><path d="m4 20 1-4.500L16.200 4.300a2.400 2.400 0 0 1 3.500 3.500L8.500 19Z" /></Line>;
export const NoIcon = () => <Line><circle cx="12" cy="12" r="9" /><path d="m5.700 5.700 12.600 12.600" /></Line>;
export const TrashIcon = () => <Line><path d="M4 6.500h16M9.500 6V4.500a1.500 1.500 0 0 1 1.500-1.500h2a1.500 1.500 0 0 1 1.500 1.500V6M6 6.500l.8 12a2.500 2.500 0 0 0 2.500 2.500h5.400a2.500 2.500 0 0 0 2.500-2.500l.8-12M10 11v5.500M14 11v5.500" /></Line>;
export const DownloadIcon = () => <Line><path d="M12 3.500v11.500M7 10.500l5 5 5-5M4 20.500h16" /></Line>;
export const CloseIcon = () => <Line><path d="m6 6 12 12M18 6 6 18" /></Line>;
export const RetryIcon = () => <Line><path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.500v4h-4" /></Line>;
export const TruckIcon = () => <Line><path d="M2.500 6.500h11v10h-11zM13.500 10h4l3.500 3.500v3h-7.500" /><circle className="wheel" cx="7" cy="17.500" r="2" /><circle className="wheel" cx="17" cy="17.500" r="2" /></Line>;
export const BackspaceIcon = () => <Line><path d="M9 5h9.500A2.500 2.500 0 0 1 21 7.500v9a2.500 2.500 0 0 1-2.500 2.500H9a2 2 0 0 1-1.500-.7L2.500 12l5-6.300A2 2 0 0 1 9 5ZM11.500 9.500l5 5M16.500 9.500l-5 5" /></Line>;
export const FaceIcon = () => <Line><path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2M8.500 9v1.500M15.500 9v1.500M12 9v4h-1M8.800 15.500c1.900 1.600 4.500 1.600 6.400 0" /></Line>;
export const FingerIcon = () => <Line><path d="M5 9.500a7.500 7.500 0 0 1 14.500 2.700c0 2-.2 3.900-.7 5.800M4.500 14c.3-.8.400-1.600.400-2.500M12 12c0 3.400-.9 6.400-2.600 9M8.500 12a3.500 3.500 0 0 1 7 0c0 3.300-.7 6.300-2 9M8.300 15.500c-.3 1.400-.9 2.800-1.700 4" /></Line>;
export const SearchIcon = () => <Line><circle cx="10.500" cy="10.500" r="7" /><path d="m16 16 5 5" /></Line>;
export const BuildingIcon = () => <Line><path d="M4 21V5.500A2.500 2.500 0 0 1 6.500 3h6A2.500 2.500 0 0 1 15 5.500V21M15 10h2.500a2.500 2.500 0 0 1 2.500 2.500V21M2.500 21h19M8 7.500h3M8 11.500h3M8 15.500h3" /></Line>;
export const FolderIcon = () => <Line><path d="M3.500 18V6.500A2 2 0 0 1 5.500 4.500h4l2.500 3h6.500a2 2 0 0 1 2 2V11M3.500 18l2.300-5.600A2.200 2.200 0 0 1 7.800 11h13.700l-2.600 7a2.200 2.200 0 0 1-2 1.500H5A1.500 1.500 0 0 1 3.500 18Z" /></Line>;
export const SaveIcon = () => <Line><path d="M5.500 3.500h10.300L20.500 8.200v10.300a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2ZM7.500 3.500v5h7v-5M7.500 20.500v-7h9v7" /></Line>;
export const TenderListIcon = () => <Line><rect x="4" y="4" width="16" height="17.500" rx="3" /><path d="M9 2.500h6V6H9zM8 11h.01M11.500 11H16M8 15.500h.01M11.500 15.500H16" /></Line>;
export const PaperIcon = () => <Line><path d="M6.500 2.500h7l5.500 5.500v11a2.500 2.500 0 0 1-2.500 2.500h-10A2.500 2.500 0 0 1 4 19V5a2.500 2.500 0 0 1 2.500-2.500ZM13 2.500V8.500h6M8 13h7M8 17h5" /></Line>;
export const NextIcon = () => <Line><path d="M4.500 12h14.500M13 6l6 6-6 6" /></Line>;
export const ClockIcon = () => <Line><circle cx="12" cy="12" r="8.500" /><path d="M12 7v5.300l3.300 2" /></Line>;
/** Абалдын белгилери: карточкада да, таблицада да бирдей. */
export const SIGNS = { waiting: ClockIcon, going: TruckIcon, done: CheckIcon, failed: CloseIcon };
