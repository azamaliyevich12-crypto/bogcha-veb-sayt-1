import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#FFFDF9" }}>
        <svg viewBox="0 0 48 48" width="180" height="180">
          <circle cx="24" cy="24" r="24" fill="#FF9F1C" />
          <circle cx="24" cy="24" r="15" fill="#FFC15E" />
          <circle cx="19" cy="22" r="2.2" fill="#1E293B" />
          <circle cx="29" cy="22" r="2.2" fill="#1E293B" />
          <path d="M18.5 27.5c3 3.5 8 3.5 11 0" stroke="#1E293B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </svg>
      </div>
    ),
    size,
  );
}
