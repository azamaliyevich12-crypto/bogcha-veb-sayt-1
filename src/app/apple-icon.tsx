import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0F5C5A" }}>
        <svg viewBox="0 0 48 48" width="180" height="180">
          <path d="M14 31a10 10 0 0 1 20 0Z" fill="#F2A93B" />
          <path
            d="M24 11v5M11.5 17.5l3.6 3.4M36.5 17.5l-3.6 3.4M9 36.5h30"
            stroke="#F2A93B"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>
    ),
    size,
  );
}
