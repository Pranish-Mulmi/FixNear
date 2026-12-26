// Small stroke icon set (24px grid). <Icon name="home" size={20} />
const P = {
  home: <><path d="M3 11l9-8 9 8" /><path d="M5 10v10h5v-6h4v6h5V10" /></>,
  requests: <><circle cx="12" cy="12" r="9" /><path d="M14.7 8.3a3 3 0 0 0-3.9 3.9L7.5 15.5a1.4 1.4 0 0 0 2 2l3.3-3.3a3 3 0 0 0 3.9-3.9l-1.8 1.8-1.5-.4-.4-1.5z" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" /></>,
  back: <path d="M19 12H5M12 5l-7 7 7 7" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  chev: <path d="M9 6l6 6-6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  plus: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>,
  check: <path d="M5 12l5 5 9-10" />,
  checkc: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>,
  ticket: <path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 0v4h18v-4a2 2 0 0 1 0-4V6H3zM9 6v12" />,
  cal: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  pin: <><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></>,
  bell: <><path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4z" /><path d="M10 21h4" /></>,
  lock: <><rect x="4" y="11" width="16" height="10" rx="3" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  wallet: <><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M3 10h18M16 15h2" /></>,
  logout: <><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><path d="M16 8l4 4-4 4M20 12H9" /></>,
  qr: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1" /></>,
  file: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>,
  receipt: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>,
  money: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>,
  usersp: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5S15.5 16.5 15.5 20M18 8v6M15 11h6" /></>,
  quote: <path d="M7 8H5a2 2 0 0 0-2 2v3h4v-3H5M17 8h-2a2 2 0 0 0-2 2v3h4v-3h-2" />,
  upload: <><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></>,
  wrench: <path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z" />,
  bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  laptop: <><rect x="4" y="5" width="16" height="11" rx="2" /><path d="M2 20h20" /></>,
  phone: <><rect x="7" y="2" width="10" height="20" rx="2.5" /><path d="M11 18h2" /></>,
  car: <><path d="M5 16V11l2-5h10l2 5v5" /><path d="M3 16h18v3H3zM7.5 12.5h.01M16.5 12.5h.01" /></>,
  broom: <><path d="M14 3l-4 8M8 11l-4 8 5 2 6-8-3-2" /><path d="M7 17l3 1" /></>,
  fan: <><circle cx="12" cy="12" r="1.8" /><path d="M12 10.2C12 6 10 3 8 3.5 6 4 7 8 10.4 10.8M13.8 12c4.200 0 7.200-2 6.700-4-.5-2-4.500-1-7.300 2.400M12 13.800c0 4.200 2 7.200 4 6.700 2-.5 1-4.500-2.400-7.300M10.200 12C6 12 3 14 3.500 16c.5 2 4.500 1 7.300-2.400" /></>,
  sofa: <><path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" /><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2M18 18v2" /></>,
  toolbox: <><rect x="3" y="8" width="18" height="12" rx="2" /><path d="M9 8V5h6v3M3 13h18" /></>,
  shield: <path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z" />,
  star: <path d="M12 3l2.800 5.800 6.200.8-4.500 4.300 1.100 6.100L12 17.200 6.400 20l1.100-6.100L3 9.600l6.200-.8z" />,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.500h.01" /></>,
};
export default function Icon({ name, size = 20, className = '', fill }) {
  return (
    <svg className={`ic ${className}`} width={size} height={size} viewBox="0 0 24 24" fill={fill || 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name] || P.toolbox}
    </svg>
  );
}
export const CAT_ICON = { plumbing: 'wrench', electrical: 'bolt', computer_repair: 'laptop', mobile_repair: 'phone', vehicle_repair: 'car', cleaning: 'broom', ac_repair: 'fan', furniture_repair: 'sofa' };
