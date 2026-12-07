import { useId, type SVGProps } from "react";

export interface MacbookProProps extends SVGProps<SVGSVGElement> {
  width?: number;
  height?: number;
  src?: string;
}

/**
 * MacBook Pro mockup (from 21st.dev). Changes from the original: the base and lip are
 * shaded like brushed aluminium, and SVG ids are unique per instance (useId) so several
 * on one page don't share a clip path.
 */
export function MacbookPro({ width = 650, height = 400, src, ...props }: MacbookProProps) {
  const uid = useId().replace(/:/g, "");
  const clip = `mbp-clip-${uid}`;
  const base = `mbp-base-${uid}`;
  const sheen = `mbp-sheen-${uid}`;
  const lip = `mbp-lip-${uid}`;
  const lid = `mbp-lid-${uid}`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <defs>
        <clipPath id={clip}>
          <rect fill="#ffffff" x="74.52" y="21.32" width="501.22" height="323.85" rx="5" ry="5" />
        </clipPath>
        {/* Aluminium: bright top edge, soft falloff, darker underside. */}
        <linearGradient id={base} x1="0" y1="362.77" x2="0" y2="383.95" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f4f5f6" />
          <stop offset="0.12" stopColor="#d9dadc" />
          <stop offset="0.55" stopColor="#b6b7ba" />
          <stop offset="1" stopColor="#7d7f83" />
        </linearGradient>
        {/* Horizontal sheen across the base, like light catching brushed metal. */}
        <linearGradient id={sheen} x1="19.04" y1="0" x2="630.96" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="0.7" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={lip} x1="0" y1="362.6" x2="0" y2="369.18" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6e7073" />
          <stop offset="1" stopColor="#a9abae" />
        </linearGradient>
        <linearGradient id={lid} x1="0" y1="13.18" x2="0" y2="362.89" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c4c5c8" />
          <stop offset="1" stopColor="#8e9093" />
        </linearGradient>
      </defs>

      <path fill={`url(#${lid})`} d="M79.56,13.18h491.32c7.23,0,13.1,5.87,13.1,13.1v336.61H66.46V26.28c0-7.23,5.87-13.1,13.1-13.1Z" />
      <path fill="#222" d="M79.96,14.24h490.45c6.83,0,12.37,5.540,12.37,12.37v336.28H67.59V26.6c0-6.83,5.54-12.37,12.37-12.37Z" />
      <path
        fill="#000"
        d="M570.25,15.74H80.34c-6.12,0-11.08,4.96-11.080,11.08v336.07h512.08V26.82c0-6.12-4.96-11.08-11.08-11.08ZM575.74,345.17H74.52V27.31c0-3.31,2.68-5.99,5.99-5.99h489.24c3.31,0,5.99,2.68,5.99,5.99v317.86Z"
      />
      <rect fill="currentColor" x="74.52" y="21.32" width="501.22" rx="5" ry="5" height="323.85" />
      {src && (
        // Starts below the camera notch (y 30.34), like a real display's menu-bar strip,
        // so the notch never covers the site's header.
        <image
          href={src}
          x="74.52"
          y="30.6"
          width="501.22"
          height="314.57"
          preserveAspectRatio="xMidYMin slice"
          clipPath={`url(#${clip})`}
        />
      )}
      <rect fill="#1d1d1d" x="69.09" y="350.51" width="512.11" height="12.48" />
      <path fill="#000" d="M298.14,21.02h54.07v6.5c0,1.56-1.27,2.82-2.82,2.82h-48.42c-1.56,0-2.82-1.270-2.82-2.82v-6.5h0Z" />

      {/* base */}
      <path
        fill={`url(#${base})`}
        d="M19.04,362.77h611.92v10.39c0,5.95-4.83,10.79-10.79,10.79H29.83c-5.95,0-10.79-4.83-10.79-10.79v-10.39h0Z"
      />
      <path
        fill={`url(#${sheen})`}
        d="M19.04,362.77h611.92v10.39c0,5.950-4.83,10.79-10.79,10.79H29.83c-5.95,0-10.79-4.83-10.79-10.79v-10.39h0Z"
      />
      <rect x="19.04" y="362.77" width="611.92" height="0.9" fill="#ffffff" opacity="0.85" />

      <path fill="#080d4c" d="M325.11,25.14c-1.99.03-1.99-3.09,0-3.06,1.99-.03,1.99,3.09,0,3.06Z" />

      <polygon fill="#b9b9bb" points="600.06 385.39 567.29 385.39 565.84 383.95 601.82 383.95 600.06 385.39" />
      <polygon fill="#292929" points="598.73 386.82 568.64 386.82 567.32 385.39 600.35 385.39 598.73 386.82" />
      <polygon fill="#b9b9bb" points="82.64 385.39 49.87 385.39 48.43 383.95 84.41 383.95 82.64 385.39" />
      <polygon fill="#292929" points="81.31 386.82 51.23 386.82 49.9 385.39 82.93 385.39 81.31 386.82" />
      {/* thumb notch */}
      <path fill={`url(#${lip})`} d="M278.11,362.6h94.05c0,3.63-2.95,6.58-6.58,6.58h-80.89c-3.63,0-6.58-2.95-6.58-6.58h0Z" />
    </svg>
  );
}
