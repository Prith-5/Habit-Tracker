"use client";

import { useState } from "react";
import { getSeedById, type PlantType } from "@/lib/game";

interface HabitPlantPreviewProps {
  plantType: PlantType;
  habitName: string;
}

const SEED_COLORS: Record<PlantType, { fill: string; highlight: string }> = {
  sunflower: { fill: "#a16207", highlight: "#eab308" },
  rose: { fill: "#9f1239", highlight: "#fb7185" },
  tulip: { fill: "#b91c1c", highlight: "#f87171" },
  lavender: { fill: "#6d28d9", highlight: "#a78bfa" },
  cactus: { fill: "#166534", highlight: "#4ade80" },
  sakura: { fill: "#be185d", highlight: "#fbcfe8" },
  lotus: { fill: "#db2777", highlight: "#f9a8d4" },
  hibiscus: { fill: "#b91c1c", highlight: "#fca5a5" },
};

function FullGrownPlantArtwork({ plantType }: { plantType: PlantType }) {
  switch (plantType) {
    case "sunflower":
      return (
        <g>
          {/* Stem */}
          <path
            d="M 200 202 V 104"
            stroke="#4d9a5b"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          {/* Paired leaves */}
          <path
            d="M 198 176 C 176 176 168 164 172 154 C 184 156 194 164 198 176 Z"
            fill="#57a866"
          />
          <path
            d="M 202 176 C 224 176 232 164 228 154 C 216 156 206 164 202 176 Z"
            fill="#489356"
          />
          <path
            d="M 198 148 C 178 148 171 137 175 128 C 186 130 194 138 198 148 Z"
            fill="#57a866"
          />
          <path
            d="M 202 148 C 222 148 229 137 225 128 C 214 130 206 138 202 148 Z"
            fill="#489356"
          />
          {/* Sunflower head */}
          <g transform="translate(200 92)">
            {[
              0, 24, 48, 72, 96, 120, 144, 168, 192, 216, 240, 264, 288, 312,
              336,
            ].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-22"
                rx="4.8"
                ry="11"
                fill={deg % 48 === 0 ? "#f59e0b" : "#fbbf24"}
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="14.5" fill="#4a2c18" />
            <circle cx="-4" cy="-4" r="1.4" fill="#7c4a26" />
            <circle cx="3" cy="-5" r="1.4" fill="#7c4a26" />
            <circle cx="5" cy="2" r="1.4" fill="#7c4a26" />
            <circle cx="-3" cy="4" r="1.4" fill="#7c4a26" />
            <circle cx="0" cy="0" r="1.5" fill="#7c4a26" />
          </g>
        </g>
      );

    case "rose":
      return (
        <g>
          {/* Thorny stem */}
          <path
            d="M 200 202 V 116"
            stroke="#3f8750"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          {/* Thorns */}
          <path d="M 198 182 L 192 179 L 198 176 Z" fill="#367545" />
          <path d="M 202 162 L 208 159 L 202 156 Z" fill="#367545" />
          <path d="M 198 138 L 193 135 L 198 132 Z" fill="#367545" />
          {/* Compound rose leaves */}
          <path
            d="M 198 172 C 178 172 170 160 175 150 C 186 152 195 160 198 172 Z"
            fill="#4ca160"
          />
          <path
            d="M 202 150 C 222 150 230 138 225 128 C 214 130 205 138 202 150 Z"
            fill="#3f8a51"
          />
          {/* Green calyx sepals */}
          <path d="M 188 118 L 200 112 L 212 118 L 200 122 Z" fill="#3f8750" />
          {/* Layered crimson rose bloom */}
          <g transform="translate(200 101)">
            <ellipse cx="-11" cy="2" rx="10" ry="12" fill="#be123c" />
            <ellipse cx="11" cy="2" rx="10" ry="12" fill="#be123c" />
            <ellipse cx="0" cy="5" rx="13" ry="11" fill="#e11d48" />
            <ellipse cx="-6" cy="-2" rx="8.5" ry="10" fill="#f43f5e" />
            <ellipse cx="6" cy="-2" rx="8.5" ry="10" fill="#f43f5e" />
            <circle cx="0" cy="-3" r="7.5" fill="#fb7185" />
            <path
              d="M -3 -3 C -3 -6 3 -6 3 -3 C 3 0 -2 1 -2 -2"
              stroke="#9f1239"
              strokeWidth="1.8"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        </g>
      );

    case "tulip":
      return (
        <g>
          {/* Broad tulip base leaves */}
          <path
            d="M 199 202 C 174 188 168 158 178 136 C 190 154 196 178 199 202 Z"
            fill="#4c9c5c"
          />
          <path
            d="M 201 202 C 226 188 232 158 222 136 C 210 154 204 178 201 202 Z"
            fill="#5eb26e"
          />
          {/* Stem */}
          <path
            d="M 200 202 V 114"
            stroke="#53a664"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Upper mid-leaves */}
          <ellipse
            cx="188"
            cy="144"
            rx="11"
            ry="4.5"
            fill="#5eb26e"
            transform="rotate(-22 188 144)"
          />
          <ellipse
            cx="212"
            cy="144"
            rx="11"
            ry="4.5"
            fill="#4c9c5c"
            transform="rotate(22 212 144)"
          />
          {/* Coral tulip cup */}
          <path
            d="M 183 114 C 181 92 192 80 200 84 C 208 80 219 92 217 114 C 215 126 185 126 183 114 Z"
            fill="#e54b3c"
          />
          <path
            d="M 191 118 C 190 96 196 82 200 79 C 204 82 210 96 209 118 Z"
            fill="#f26755"
          />
        </g>
      );

    case "lavender":
      return (
        <g>
          {/* Main stem */}
          <path
            d="M 200 202 V 104"
            stroke="#4c8c59"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Narrow lavender leaves */}
          {[178, 156, 134].map((y) => (
            <g key={y}>
              <ellipse
                cx="186"
                cy={y}
                rx="12"
                ry="4"
                fill="#599e67"
                transform={`rotate(-26 186 ${y})`}
              />
              <ellipse
                cx="214"
                cy={y}
                rx="12"
                ry="4"
                fill="#478554"
                transform={`rotate(26 214 ${y})`}
              />
            </g>
          ))}
          {/* Stacked violet flower spike */}
          <ellipse cx="195" cy="112" rx="5.5" ry="6.5" fill="#7c5cdb" />
          <ellipse cx="205" cy="110" rx="5.5" ry="6.5" fill="#8b6be8" />
          <ellipse cx="194" cy="100" rx="5.5" ry="6.5" fill="#8b6be8" />
          <ellipse cx="206" cy="98" rx="5.5" ry="6.5" fill="#9f82f5" />
          <ellipse cx="195" cy="88" rx="5" ry="6" fill="#9f82f5" />
          <ellipse cx="205" cy="86" rx="5" ry="6" fill="#b197fc" />
          <ellipse cx="200" cy="76" rx="5.5" ry="7" fill="#c4b5fd" />
        </g>
      );

    case "cactus":
      return (
        <g>
          {/* Left arm */}
          <path
            d="M 186 164 H 170 C 164 164 162 158 162 150 V 134 C 162 126 174 126 174 134 V 150 H 186"
            fill="#43a05b"
          />
          {/* Right arm */}
          <path
            d="M 214 152 H 230 C 236 152 238 146 238 138 V 124 C 238 116 226 116 226 124 V 138 H 214"
            fill="#398d4f"
          />
          {/* Main trunk */}
          <rect x="184" y="108" width="32" height="94" rx="16" fill="#4cb867" />
          {/* Vertical rib lines */}
          <path
            d="M 194 114 V 196 M 206 114 V 196"
            stroke="#36874b"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.65"
          />
          {/* Desert pink flower crown */}
          <g transform="translate(200 102)">
            <ellipse
              cx="-9"
              cy="0"
              rx="6"
              ry="4"
              fill="#f472b6"
              transform="rotate(-18 -9 0)"
            />
            <ellipse
              cx="9"
              cy="0"
              rx="6"
              ry="4"
              fill="#f472b6"
              transform="rotate(18 9 0)"
            />
            <ellipse
              cx="-5"
              cy="-6"
              rx="5"
              ry="6"
              fill="#ec4899"
              transform="rotate(-12 -5 -6)"
            />
            <ellipse
              cx="5"
              cy="-6"
              rx="5"
              ry="6"
              fill="#ec4899"
              transform="rotate(12 5 -6)"
            />
            <ellipse cx="0" cy="-8" rx="5" ry="7" fill="#f9a8d4" />
            <circle cx="0" cy="-2" r="3.5" fill="#fde047" />
          </g>
        </g>
      );

    case "sakura":
      return (
        <g>
          {/* Graceful cherry blossom branch */}
          <path
            d="M 200 202 Q 192 162 204 128 Q 212 108 224 92"
            stroke="#784b38"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 196 154 Q 178 138 164 122"
            stroke="#784b38"
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 204 134 Q 222 126 238 118"
            stroke="#784b38"
            strokeWidth="3.4"
            strokeLinecap="round"
            fill="none"
          />
          {/* Small fresh leaves */}
          <ellipse
            cx="180"
            cy="144"
            rx="8"
            ry="3.5"
            fill="#56a366"
            transform="rotate(-35 180 144)"
          />
          <ellipse
            cx="218"
            cy="104"
            rx="8"
            ry="3.5"
            fill="#56a366"
            transform="rotate(28 218 104)"
          />
          {/* 5-petal sakura blossoms */}
          {[
            { x: 224, y: 92, scale: 1 },
            { x: 164, y: 122, scale: 0.92 },
            { x: 202, y: 112, scale: 0.95 },
            { x: 238, y: 118, scale: 0.85 },
            { x: 184, y: 136, scale: 0.8 },
          ].map((b, idx) => (
            <g
              key={idx}
              transform={`translate(${b.x} ${b.y}) scale(${b.scale})`}
            >
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-8"
                  rx="4.6"
                  ry="7.5"
                  fill={deg % 144 === 0 ? "#fbcfe8" : "#f9a8d4"}
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle cx="0" cy="0" r="3.2" fill="#db2777" />
              <circle cx="0" cy="0" r="1.4" fill="#fde047" />
            </g>
          ))}
          {/* Drifting petals */}
          <ellipse
            cx="154"
            cy="154"
            rx="4"
            ry="2.2"
            fill="#fbcfe8"
            transform="rotate(-25 154 154)"
          />
          <ellipse
            cx="248"
            cy="146"
            rx="3.8"
            ry="2"
            fill="#f9a8d4"
            transform="rotate(20 248 146)"
          />
        </g>
      );

    case "lotus":
      return (
        <g>
          {/* Stems */}
          <path
            d="M 196 202 Q 182 178 170 160"
            stroke="#3b8259"
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 204 202 Q 218 180 230 162"
            stroke="#3b8259"
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 200 202 V 124"
            stroke="#48996a"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          {/* Sacred lotus lily pads */}
          <ellipse cx="168" cy="160" rx="22" ry="7.5" fill="#2f7a53" />
          <ellipse cx="168" cy="159" rx="18" ry="5.5" fill="#3f9668" />
          <ellipse cx="232" cy="162" rx="20" ry="7" fill="#2f7a53" />
          <ellipse cx="232" cy="161" rx="16" ry="5" fill="#3f9668" />
          {/* Multi-layered pink sacred lotus blossom */}
          <g transform="translate(200 112)">
            {/* Outer wide petals */}
            <ellipse
              cx="-18"
              cy="6"
              rx="11"
              ry="5.5"
              fill="#ec4899"
              transform="rotate(-22 -18 6)"
            />
            <ellipse
              cx="18"
              cy="6"
              rx="11"
              ry="5.5"
              fill="#ec4899"
              transform="rotate(22 18 6)"
            />
            {/* Mid cupped petals */}
            <ellipse
              cx="-12"
              cy="0"
              rx="8.5"
              ry="13"
              fill="#f472b6"
              transform="rotate(-28 -12 0)"
            />
            <ellipse
              cx="12"
              cy="0"
              rx="8.5"
              ry="13"
              fill="#f472b6"
              transform="rotate(28 12 0)"
            />
            {/* Inner upright petals */}
            <ellipse
              cx="-6"
              cy="-3"
              rx="7"
              ry="14"
              fill="#f9a8d4"
              transform="rotate(-12 -6 -3)"
            />
            <ellipse
              cx="6"
              cy="-3"
              rx="7"
              ry="14"
              fill="#f9a8d4"
              transform="rotate(12 6 -3)"
            />
            {/* Center petal & golden pod */}
            <ellipse cx="0" cy="-5" rx="6.5" ry="15" fill="#fbcfe8" />
            <circle cx="0" cy="-8" r="3" fill="#fbbf24" />
          </g>
        </g>
      );

    case "hibiscus":
      return (
        <g>
          {/* Stem */}
          <path
            d="M 200 202 V 118"
            stroke="#397d4c"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          {/* Glossy tropical hibiscus leaves */}
          <path
            d="M 198 176 C 174 176 164 162 170 150 C 184 152 194 162 198 176 Z"
            fill="#2f7544"
          />
          <path
            d="M 202 164 C 226 164 236 150 230 138 C 216 140 206 150 202 164 Z"
            fill="#3d8f56"
          />
          <path
            d="M 198 144 C 178 144 170 132 175 122 C 186 124 194 132 198 144 Z"
            fill="#3d8f56"
          />
          {/* 5-petaled scarlet hibiscus blossom */}
          <g transform="translate(200 103)">
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-13"
                rx="10.5"
                ry="13"
                fill={deg % 144 === 0 ? "#dc2626" : "#ef4444"}
                transform={`rotate(${deg})`}
              />
            ))}
            {/* Deep crimson eye */}
            <circle cx="0" cy="0" r="7" fill="#7f1d1d" />
            {/* Prominent staminal column with golden pollen */}
            <path
              d="M 0 0 Q 8 -10 15 -20"
              stroke="#fca5a5"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="15" cy="-20" r="2.6" fill="#fde047" />
            <circle cx="12" cy="-17" r="1.8" fill="#f59e0b" />
            <circle cx="17" cy="-17" r="1.8" fill="#f59e0b" />
          </g>
        </g>
      );
  }
}

export function HabitPlantPreview({
  plantType,
  habitName,
}: HabitPlantPreviewProps) {
  const [viewMode, setViewMode] = useState<"auto" | "seed" | "bloom">("auto");
  const seed = getSeedById(plantType);
  const seedName = (seed?.name ?? plantType).toLowerCase();
  const seedPalette = SEED_COLORS[plantType];

  // Auto mode starts as the misty seed-to-bloom preview, then lights up in full color as you type
  const showFullBloom =
    viewMode === "bloom" ||
    (viewMode === "auto" && habitName.trim().length > 0);

  return (
    <div className="relative flex h-full min-h-[280px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[#141d18] shadow-inner">
      {/* Scenic dusk / daylight garden landscape */}
      <svg
        viewBox="0 0 400 280"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="previewSkyDark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3c3747" />
            <stop offset="55%" stopColor="#4c4557" />
            <stop offset="100%" stopColor="#353240" />
          </linearGradient>
          <linearGradient id="previewSkyLight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c7e2d4" />
            <stop offset="60%" stopColor="#e3efe6" />
            <stop offset="100%" stopColor="#d1e4d6" />
          </linearGradient>
          <radialGradient id="previewGlow" cx="50%" cy="48%" r="48%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sky */}
        <rect
          width="400"
          height="280"
          fill="url(#previewSkyDark)"
          className="theme-show-dark"
        />
        <rect
          width="400"
          height="280"
          fill="url(#previewSkyLight)"
          className="theme-show-light"
        />

        {/* Twinkling stars (dark) & soft sun (light) */}
        <g className="theme-show-dark" fill="#e2e8f0">
          <circle cx="58" cy="34" r="1.2" opacity="0.6" />
          <circle cx="128" cy="22" r="1" opacity="0.45" />
          <circle cx="294" cy="32" r="1.3" opacity="0.55" />
          <circle cx="348" cy="48" r="1" opacity="0.4" />
        </g>
        <g className="theme-show-light">
          <circle cx="332" cy="44" r="24" fill="#fde68a" opacity="0.65" />
          <circle cx="332" cy="44" r="42" fill="#fef3c7" opacity="0.3" />
        </g>

        {/* Distant rolling hills */}
        <path
          d="M 0 112 Q 70 86 155 104 Q 250 120 315 80 Q 365 56 400 76 L 400 170 L 0 170 Z"
          className="theme-show-dark"
          fill="#4a4859"
        />
        <path
          d="M 0 112 Q 70 86 155 104 Q 250 120 315 80 Q 365 56 400 76 L 400 170 L 0 170 Z"
          className="theme-show-light"
          fill="#a9ccb5"
        />

        {/* Scalloped garden hedgerow bushes */}
        <path
          d="M -10 190 L -10 144 Q 24 126 58 142 Q 98 122 138 142 Q 178 124 218 142 Q 258 122 298 140 Q 338 122 374 140 Q 394 130 410 142 L 410 190 Z"
          className="theme-show-dark"
          fill="#2d4436"
        />
        <path
          d="M -10 190 L -10 144 Q 24 126 58 142 Q 98 122 138 142 Q 178 124 218 142 Q 258 122 298 140 Q 338 122 374 140 Q 394 130 410 142 L 410 190 Z"
          className="theme-show-light"
          fill="#639674"
        />

        {/* Soil bed upper rim */}
        <rect
          x="0"
          y="182"
          width="400"
          height="14"
          className="theme-show-dark"
          fill="#403126"
        />
        <rect
          x="0"
          y="182"
          width="400"
          height="14"
          className="theme-show-light"
          fill="#7c5b43"
        />

        {/* Main dark soil bed */}
        <rect
          x="0"
          y="194"
          width="400"
          height="86"
          className="theme-show-dark"
          fill="#31231a"
        />
        <rect
          x="0"
          y="194"
          width="400"
          height="86"
          className="theme-show-light"
          fill="#664a36"
        />

        {/* Winding dirt path leading up to the plant */}
        <path
          d="M 48 280 Q 132 246 190 202 L 210 202 Q 168 250 112 280 Z"
          className="theme-show-dark"
          fill="#473528"
        />
        <path
          d="M 48 280 Q 132 246 190 202 L 210 202 Q 168 250 112 280 Z"
          className="theme-show-light"
          fill="#85634a"
        />

        {/* Soft spotlight behind the featured plant */}
        <circle cx="200" cy="140" r="95" fill="url(#previewGlow)" />

        {/* Center soil mound */}
        <ellipse cx="200" cy="204" rx="46" ry="11" fill="#4f3626" />
        <ellipse cx="200" cy="202" rx="36" ry="7" fill="#634532" />

        {/* Full-grown plant preview (smoothly shifts between misty silhouette & full vivid bloom) */}
        <g
          className="transition-all duration-500"
          style={{
            opacity: showFullBloom ? 1 : 0.42,
            filter: showFullBloom ? "none" : "saturate(0.55)",
          }}
        >
          <FullGrownPlantArtwork plantType={plantType} />
        </g>

        {/* Seed nestled on the soil mound */}
        <g
          className="transition-opacity duration-300"
          style={{ opacity: showFullBloom ? 0.35 : 1 }}
        >
          <ellipse
            cx="200"
            cy="198"
            rx="6.5"
            ry="5"
            fill={seedPalette.fill}
            transform="rotate(-12 200 198)"
          />
          <ellipse
            cx="201.5"
            cy="196.8"
            rx="2.6"
            ry="1.6"
            fill={seedPalette.highlight}
            opacity="0.85"
            transform="rotate(-12 201.5 196.8)"
          />
        </g>

        {/* Foreground corner leaves (bottom-left & bottom-right) */}
        <path
          d="M -6 226 C 28 216 44 238 30 264 C 14 274 -4 268 -6 226 Z"
          fill="#356643"
        />
        <path
          d="M -4 256 C 22 252 38 266 34 284 L -4 284 Z"
          fill="#437d53"
        />
        <path
          d="M 406 226 C 372 216 356 238 370 264 C 386 274 404 268 406 226 Z"
          fill="#356643"
        />
        <path
          d="M 404 256 C 378 252 362 266 366 284 L 404 284 Z"
          fill="#437d53"
        />

        {/* Delicate grass blades along the bottom rim */}
        <g
          stroke="#4b8356"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.75"
        >
          {[
            46, 62, 78, 96, 118, 142, 168, 194, 218, 244, 270, 294, 318, 340,
            356,
          ].map((x, idx) => (
            <path
              key={x}
              d={`M ${x} 280 L ${x + (idx % 2 === 0 ? -3 : 3)} ${268 - (idx % 3) * 3}`}
            />
          ))}
        </g>
      </svg>

      {/* Top overlay: stage toggle pill */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3.5">
        <span className="max-w-[180px] truncate rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-sm">
          {habitName.trim() ? habitName.trim() : seed?.name ?? plantType}
        </span>

        <button
          type="button"
          onClick={() =>
            setViewMode((prev) =>
              prev === "bloom" ||
              (prev === "auto" && habitName.trim().length > 0)
                ? "seed"
                : "bloom",
            )
          }
          className="rounded-full bg-black/50 px-3 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-sm transition hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cta)]"
        >
          {showFullBloom ? "Day 14 · Full bloom" : "Day 1 · Seed preview"}
        </button>
      </div>

      {/* Bottom caption */}
      <div className="relative z-10 px-4 pb-3.5 text-center">
        <p className="inline-block rounded-full bg-black/45 px-3.5 py-1 text-xs font-medium text-white/90 backdrop-blur-sm">
          A {seedName} blooms at 14 check-ins
        </p>
      </div>
    </div>
  );
}