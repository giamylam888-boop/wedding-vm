// Bộ icon nét vẽ tay đồng nhất (stroke 1.6, bo tròn) – dùng cho Timeline và Element.
import type { CSSProperties, ReactNode } from 'react';
import type { TimelineIconName } from '../../config/types';

const P: Record<TimelineIconName, ReactNode> = {
  envelope: (
    <>
      <path d="M8.5 17.5c-.3 4 0 9.5.4 13.2.2 1.4 1.3 2.3 2.8 2.3 8.7.2 17.5.1 26.4-.2 1.4 0 2.4-1.1 2.5-2.5.3-4.5.3-9.1-.1-13.4-.1-1.3-1.2-2.3-2.6-2.3-8.8-.2-17.6-.1-26.6.3-1.5.1-2.7 1.1-2.8 2.6z" />
      <path d="M9.6 16.6c4.6 3.9 9.3 7.4 13.9 10.4.7.4 1.6.4 2.2 0 4.6-3.2 9.1-6.6 13.5-10.5" />
      <path d="M24.4 21.8c-1.1-1.3-3.2-.6-3 1.1.2 1.6 3.1 3.1 3.1 3.1s2.8-1.5 2.9-3.2c.1-1.6-1.9-2.2-3-1z" />
    </>
  ),
  bouquet: (
    <>
      <path d="M19.5 26.5 24 42l4.6-15.5" />
      <path d="M17.6 26.2c4.4 1.3 8.8 1.3 13 0" />
      <circle cx="24" cy="14.5" r="4.6" />
      <circle cx="16.8" cy="18.6" r="3.9" />
      <circle cx="31.3" cy="18.7" r="3.9" />
      <path d="M24 12.8c-.9.8-.9 2.5.3 3.1" />
      <path d="M12.8 22.4c-2.6.5-4.3-.8-4.4-3 2.2-.4 4 .6 4.4 3zM35.2 22.4c2.6.5 4.3-.8 4.4-3-2.2-.4-4 .6-4.4 3z" />
      <path d="M21.3 33.4c1.7 1.3 3.7 1.4 5.6 0" />
    </>
  ),
  camera: (
    <>
      <path d="M7.8 17.6c-.2 4.5-.1 9.6.3 13.7.1 1.3 1.1 2.2 2.4 2.2 9.1.3 18.2.2 27.2-.1 1.3 0 2.3-1 2.4-2.3.3-4.3.3-8.8 0-13.1-.1-1.3-1.1-2.3-2.4-2.3h-5.3l-2.1-3.3c-.4-.6-1-.9-1.7-.9h-8.3c-.7 0-1.3.4-1.7 1l-1.9 3.2h-6.4c-1.3 0-2.4 1-2.5 2.3z" />
      <circle cx="24" cy="24.3" r="5.9" />
      <path d="M21.6 22.4c.7-.8 1.9-1.1 2.9-.8" />
      <path d="M34.8 19.4h1.6" />
    </>
  ),
  rings: (
    <>
      <circle cx="18.5" cy="28.2" r="8.6" />
      <circle cx="29.6" cy="28.2" r="8.6" />
      <path d="M26.3 15.6 29.7 12l3.3 3.6-3.3 2.6z" />
      <path d="M26.3 15.6h6.7" />
      <path d="M14.2 24.8c.9-1.4 2.4-2.3 4-2.4" />
    </>
  ),
  champagne: (
    <>
      <path d="M13.2 11.4c-1.4 4.8-1.6 9.4 1.3 12 1.9 1.6 4.6 1.4 6.1-.6 2.1-2.9 1.1-7.4-.9-11.6z" />
      <path d="M17.5 24.3 16.6 37M12.7 37.6c2.6-.6 5.2-.6 7.8.1" />
      <path d="M34.8 11.4c1.4 4.8 1.6 9.4-1.3 12-1.9 1.6-4.6 1.4-6.1-.6-2.1-2.9-1.1-7.4.9-11.6z" />
      <path d="M30.5 24.3l.9 12.7M35.3 37.6c-2.6-.6-5.2-.6-7.8.1" />
      <path d="M14 16.2c2.1.6 4.2.6 6.3-.1M27.7 16.1c2.1.7 4.2.7 6.3.1" />
      <path d="M24 6.6v2.6M20.8 7.8l1.2 1.8M27.2 7.8 26 9.6" />
    </>
  ),
  dinner: (
    <>
      <circle cx="24" cy="25" r="10.6" />
      <circle cx="24" cy="25" r="6.2" />
      <path d="M8.4 12.5v8.6c0 1.2.9 2.1 2.1 2.1v14.5M10.5 12.4v6.5M12.6 12.5v8.6c0 1.2-.9 2.1-2.1 2.1" />
      <path d="M39.4 37.7V12.6c-2.8 1.6-4 5.8-3.6 11.3h3.6" />
    </>
  ),
  mic: (
    <>
      <path d="M19.4 10.2c-.3 3.7-.2 7.5.1 10.6.2 2.4 2.2 4.2 4.6 4.1 2.3-.1 4.2-1.9 4.3-4.2.2-3.4.2-7 0-10.4-.2-2.4-2.2-4.2-4.6-4.1-2.3 0-4.2 1.7-4.4 4z" />
      <path d="M15.2 19.8c.2 5.2 4.1 9 8.9 9s8.6-3.8 8.7-9M24 28.9v7.6M18.6 37.1c3.6-.5 7.2-.5 10.8 0" />
      <path d="M19.6 14.4h3M19.6 18.2h3" />
    </>
  ),
  music: (
    <>
      <path d="M18.6 33.1V13.2c5.6-1.2 11.3-2.5 16.9-3.9v19.7" />
      <ellipse cx="14.9" cy="33.4" rx="3.9" ry="3.1" />
      <ellipse cx="31.7" cy="29.3" rx="3.9" ry="3.1" />
      <path d="M18.7 18.3c5.6-1.4 11.2-2.7 16.8-4" />
    </>
  ),
  cake: (
    <>
      <path d="M11.4 38.3c-.2-3.4-.1-6.7.2-10 8.2-.6 16.5-.6 24.7 0 .3 3.3.4 6.6.2 10" />
      <path d="M9 38.6c10 .4 20 .4 30 0" />
      <path d="M15.2 28.1c-.1-2.4 0-4.7.2-7 5.8-.4 11.5-.4 17.3 0 .2 2.3.3 4.6.2 7" />
      <path d="M11.6 31.2c2 1.6 4 1.6 6 0 2 1.6 4.1 1.6 6.1 0 2 1.6 4.1 1.6 6.1 0 2 1.6 4.1 1.6 6.1 0" />
      <path d="M24 21v-5.2M24 15.8c-1.4-1.2-1.5-3 0-4.8 1.6 1.7 1.4 3.6 0 4.8z" />
    </>
  ),
  heart: (
    <>
      <path d="M24 38.4S9.4 30.1 9.4 19.6c0-4.5 3.4-7.9 7.5-7.9 2.9 0 5.4 1.5 7.1 4 1.7-2.5 4.2-4 7.1-4 4.1 0 7.5 3.4 7.5 7.9 0 10.5-14.6 18.8-14.6 18.8z" />
      <path d="M14.6 18.4c.3-1.6 1.5-2.8 3-3.1" />
    </>
  ),
  car: (
    <>
      <path d="M8.5 30.5c-.2-2.5.1-4.9.9-6.9l3.8-7.4c.5-1 1.5-1.6 2.6-1.6h16.4c1.1 0 2.1.6 2.6 1.6l3.8 7.4c.8 2 1.1 4.4.9 6.9-9.9.6-20.6.6-31 0z" />
      <circle cx="15.4" cy="32.1" r="3.4" />
      <circle cx="32.6" cy="32.1" r="3.4" />
      <path d="M11.2 23.4c8.5-.5 17.1-.5 25.6 0" />
      <path d="M22.5 11.2c-.8-1-2.4-.4-2.2.9.2 1.2 2.3 2.3 2.3 2.3s2.1-1.1 2.2-2.4c.1-1.2-1.4-1.7-2.3-.8z" />
    </>
  ),
  church: (
    <>
      <path d="M12.8 39V24.5L24 15.6l11.2 8.9V39" />
      <path d="M9.6 39.2c9.6.3 19.2.3 28.8 0" />
      <path d="M24 15.6V7.8M21.2 10.4h5.6" />
      <path d="M20.6 39v-6.5c0-1.9 1.5-3.4 3.4-3.4s3.4 1.5 3.4 3.4V39" />
      <circle cx="24" cy="23.4" r="2.1" />
    </>
  ),
  gift: (
    <>
      <path d="M10.6 21.2c-.1 5.6 0 11.2.3 16.6 8.7.4 17.5.4 26.2 0 .3-5.4.4-11 .3-16.6" />
      <path d="M8.6 16.4c10.3-.4 20.5-.4 30.8 0v4.9c-10.3.4-20.5.4-30.8 0z" />
      <path d="M24 16.4v21.5" />
      <path d="M24 16.3c-2.8-4.6-8.5-5.9-8.8-2.6-.2 2.6 4.3 2.9 8.8 2.6zM24 16.3c2.8-4.6 8.5-5.9 8.8-2.6.2 2.6-4.3 2.9-8.8 2.6z" />
    </>
  ),
  dress: (
    <>
      <path d="M19.6 8.6c.3 3 .7 5.6 1.4 7.8M28.4 8.6c-.3 3-.7 5.6-1.4 7.8" />
      <path d="M20.9 16.4c2 .9 4.2.9 6.2 0 .3 2.6.9 4.6 2 6.1" />
      <path d="M20.9 16.4c-.3 2.6-.9 4.6-2 6.1" />
      <path d="M18.9 22.5c-3.1 5.3-6.1 10.6-8 16.2 8.7 1.1 17.5 1.1 26.2 0-1.9-5.6-4.9-10.9-8-16.2-3.3.8-6.9.8-10.2 0z" />
      <path d="M18 30.8c1.9 1.2 3.9 1.2 6 0 2.1 1.2 4.1 1.2 6 0" />
    </>
  ),
};

export const TIMELINE_ICON_LABELS: Record<TimelineIconName, string> = {
  envelope: 'Phong thư',
  bouquet: 'Bó hoa',
  camera: 'Máy ảnh',
  rings: 'Nhẫn cưới',
  champagne: 'Ly champagne',
  dinner: 'Đĩa & dao nĩa',
  mic: 'Micro',
  music: 'Nốt nhạc',
  cake: 'Bánh cưới',
  heart: 'Trái tim',
  car: 'Xe hoa',
  church: 'Lễ đường',
  gift: 'Hộp quà',
  dress: 'Váy cưới',
};

export function HandIcon({
  name,
  className,
  style,
  color = 'currentColor',
  wash = 'var(--c-primary)',
  title,
}: {
  name: TimelineIconName;
  className?: string;
  style?: CSSProperties;
  color?: string;
  wash?: string | null;
  title?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} style={style} role={title ? 'img' : undefined} aria-label={title} aria-hidden={!title}>
      {wash && (
        <path
          d="M24.6 6.8c8.4.4 15.9 6.1 16.6 14.6.8 9.3-5.4 18.6-15.3 19.8-9.6 1.2-18.8-5.5-19.2-15.1C6.3 15.5 14.6 6.3 24.6 6.8z"
          fill={wash}
          opacity="0.45"
        />
      )}
      <g fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {P[name] ?? P.heart}
      </g>
    </svg>
  );
}

// Icon giao diện nhỏ (nét đơn) cho nút bấm
export function UiIcon({ name, className = 'h-4 w-4' }: { name: string; className?: string }) {
  const paths: Record<string, ReactNode> = {
    map: <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />,
    route: <path d="M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 15V9a4 4 0 0 1 4-4h2M18 9v6a4 4 0 0 1-4 4h-2" />,
    calendar: <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M9 3v4M15 3v4" />,
    copy: <path d="M9 9h10v10H9zM5 15V5h10" />,
    check: <path d="m5 12 5 5 9-10" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    left: <path d="m15 6-6 6 6 6" />,
    right: <path d="m9 6 6 6-6 6" />,
    play: <path d="M8 5v14l11-7z" />,
    pause: <path d="M8 5v14M16 5v14" />,
    gift: <path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-4-6-4-6-1.5S10 7 12 7zm0 0c2-4 6-4 6-1.5S14 7 12 7z" />,
    heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
    clock: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" />,
    pin: <path d="M12 21s-6-5.6-6-11a6 6 0 1 1 12 0c0 5.4-6 11-6 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />,
    zoomin: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4M11 8v6M8 11h6" />,
    zoomout: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4M8 11h6" />,
  };
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {paths[name] ?? paths.heart}
    </svg>
  );
}
