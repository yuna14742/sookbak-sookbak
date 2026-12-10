import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 24): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});

/** 눈송이 결정 찜 아이콘 (DESIGN.md snowflake-toggle): 가지 6개 + V자 곁가지 + 가운데 육각형 */
export function Snowflake({ size, filled, ...p }: P & { filled?: boolean }) {
  const arms = [0, 60, 120, 180, 240, 300];
  return (
    <svg {...base(size)} {...p}>
      {arms.map((a) => (
        <g key={a} transform={`rotate(${a} 12 12)`}>
          <path d="M12 9.2V2.8" />
          <path d="M12 5.2 9.9 3.4M12 5.2l2.1-1.8" />
        </g>
      ))}
      <path d="M12 9.2l2.42 1.4v2.8L12 14.8l-2.42-1.4v-2.8z" fill={filled ? "currentColor" : "none"} />
      {filled &&
        arms.map((a) => (
          <g key={`f${a}`} transform={`rotate(${a} 12 12)`}>
            <path d="M12 9.2V2.8" strokeWidth={2.6} />
          </g>
        ))}
    </svg>
  );
}

export const HomeIcon = ({ size, filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(size)} {...p}>
    <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" fill={filled ? "currentColor" : "none"} />
  </svg>
);
export const ChatIcon = ({ size, filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(size)} {...p}>
    <path d="M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-4.5 3.5V17H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" fill={filled ? "currentColor" : "none"} />
  </svg>
);
export const UserIcon = ({ size, filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="8.5" r="4" fill={filled ? "currentColor" : "none"} />
    <path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" fill={filled ? "currentColor" : "none"} />
  </svg>
);
export const SearchIcon = (p: P) => (
  <svg {...base(p.size)} {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </svg>
);
export const BackIcon = (p: P) => (
  <svg {...base(p.size)} {...p}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
export const MoreIcon = (p: P) => (
  <svg {...base(p.size)} {...p}>
    <circle cx="12" cy="5.5" r="1" fill="currentColor" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
    <circle cx="12" cy="18.5" r="1" fill="currentColor" />
  </svg>
);
export const LockIcon = (p: P) => (
  <svg {...base(p.size ?? 18)} {...p}>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);
export const PlusIcon = (p: P) => (
  <svg {...base(p.size)} {...p}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const InfoIcon = (p: P) => (
  <svg {...base(p.size ?? 16)} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </svg>
);
export const WarnIcon = (p: P) => (
  <svg {...base(p.size ?? 16)} {...p}>
    <path d="M12 4 2.8 19.5h18.4z" />
    <path d="M12 10v4M12 17h.01" />
  </svg>
);
export const CloseIcon = (p: P) => (
  <svg {...base(p.size)} {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const RefreshIcon = (p: P) => (
  <svg {...base(p.size ?? 20)} {...p}>
    <path d="M19 12a7 7 0 1 1-2-4.9" />
    <path d="M19 4v4h-4" />
  </svg>
);
export const ChevronDown = (p: P) => (
  <svg {...base(p.size ?? 16)} {...p}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
export const ChevronLeft = (p: P) => (
  <svg {...base(p.size)} {...p}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
export const ChevronRight = (p: P) => (
  <svg {...base(p.size)} {...p}>
    <path d="m9 5 7 7-7 7" />
  </svg>
);
export const CameraIcon = (p: P) => (
  <svg {...base(p.size)} {...p}>
    <path d="M4 8h3l1.5-2h7L17 8h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);
export const HouseIcon = (p: P) => (
  <svg {...base(p.size ?? 32)} {...p}>
    <path d="M4 11 12 4.5l8 6.5v9H4z" />
    <path d="M10 20v-5h4v5" />
  </svg>
);
export const CheckIcon = (p: P) => (
  <svg {...base(p.size ?? 20)} {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const SendIcon = (p: P) => (
  <svg {...base(p.size)} {...p}>
    <path d="M4 12 20 4l-6 16-2.5-6.5z" />
  </svg>
);

/** 구글 로그인 버튼용 G 로고 (Google 브랜드 가이드 색 그대로) */
export const GoogleG = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
