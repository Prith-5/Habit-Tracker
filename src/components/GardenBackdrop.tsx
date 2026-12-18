// src/components/GardenBackdrop.tsx
const MOTES = [
  { left: "12%", top: "24%", size: 5, delay: "0s", duration: "7.5s" },
  { left: "26%", top: "62%", size: 4, delay: "1.4s", duration: "6.5s" },
  { left: "78%", top: "20%", size: 6, delay: "0.8s", duration: "8.2s" },
  { left: "86%", top: "54%", size: 4, delay: "2.1s", duration: "7s" },
  { left: "44%", top: "16%", size: 3, delay: "3s", duration: "9s" },
  { left: "64%", top: "70%", size: 5, delay: "1.9s", duration: "7.8s" },
];

export function GardenBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none transition-colors duration-300"
      style={{
        background:
          "linear-gradient(180deg, var(--garden-sky-top) 0%, var(--garden-sky-mid) 56%, var(--garden-sky-bottom) 100%)",
      }}
    >
      {/* Soft canopy light washes */}
      <div
        className="absolute -right-20 -top-24 h-96 w-96 rounded-full blur-3xl"
        style={{ background: "var(--garden-glow)" }}
      />
      <div
        className="absolute -left-24 top-1/4 h-80 w-80 rounded-full opacity-45 blur-3xl"
        style={{ background: "var(--garden-hill-back)" }}
      />

      {/* Floating pollen (light) / fireflies (dark) */}
      {MOTES.map((mote, index) => (
        <span
          key={index}
          className="garden-mote absolute rounded-full"
          style={{
            left: mote.left,
            top: mote.top,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
            backgroundColor: "var(--garden-mote)",
            animationDelay: mote.delay,
            animationDuration: mote.duration,
          }}
        />
      ))}

      {/* Layered botanical horizon */}
      <svg
        viewBox="0 0 1440 340"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-44 w-full sm:h-56 md:h-64"
        fill="none"
      >
        {/* Distant misty ridge */}
        <path
          d="M0 220 C240 150, 480 165, 760 205 C1020 242, 1240 155, 1440 185 L1440 340 L0 340 Z"
          fill="var(--garden-hill-back)"
        />

        {/* Mid meadow hill */}
        <path
          d="M0 250 C280 195, 520 260, 840 220 C1100 188, 1280 235, 1440 215 L1440 340 L0 340 Z"
          fill="var(--garden-hill-mid)"
        />

        {/* Left botanical cluster: Fern fronds, Lavender, and Tulip */}
        <g className="garden-sway">
          <path
            d="M115 280 C95 235, 75 200, 42 178"
            stroke="var(--garden-flora-2)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M84 226 C64 222, 54 212, 46 202 M96 248 C74 248, 62 242, 52 232 M72 204 C56 196, 48 188, 42 178"
            stroke="var(--garden-flora-2)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M132 282 C136 225, 152 184, 184 156"
            stroke="var(--garden-flora-1)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M144 228 C162 222, 174 212, 184 202 M138 250 C158 248, 172 240, 184 232 M156 202 C170 194, 178 184, 186 172"
            stroke="var(--garden-flora-1)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        {/* Lavender stems */}
        <g className="garden-sway" style={{ animationDelay: "1.2s" }}>
          <path
            d="M236 278 Q232 226 226 176"
            stroke="var(--garden-flora-2)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse cx="226" cy="174" rx="5" ry="8" fill="var(--garden-petal-lavender)" />
          <ellipse cx="221" cy="186" rx="4.5" ry="7" fill="var(--garden-petal-lavender)" opacity="0.9" />
          <ellipse cx="232" cy="188" rx="4.5" ry="7" fill="var(--garden-petal-lavender)" opacity="0.85" />
          <ellipse cx="224" cy="200" rx="4.5" ry="7" fill="var(--garden-petal-lavender)" opacity="0.8" />
          <ellipse cx="233" cy="202" rx="4" ry="6.5" fill="var(--garden-petal-lavender)" opacity="0.75" />

          <path
            d="M262 282 Q268 236 274 196"
            stroke="var(--garden-flora-1)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <ellipse cx="274" cy="194" rx="4.5" ry="7.5" fill="var(--garden-petal-lavender)" opacity="0.9" />
          <ellipse cx="269" cy="206" rx="4" ry="6.5" fill="var(--garden-petal-lavender)" opacity="0.8" />
          <ellipse cx="278" cy="208" rx="4" ry="6.5" fill="var(--garden-petal-lavender)" opacity="0.8" />
        </g>

        {/* Tulip */}
        <g className="garden-sway" style={{ animationDelay: "2s" }}>
          <path
            d="M350 288 Q348 250 352 214"
            stroke="var(--garden-flora-2)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M350 272 C332 258, 326 244, 330 228 C340 242, 346 254, 350 268 Z"
            fill="var(--garden-flora-1)"
          />
          <path
            d="M338 208 C338 194, 346 186, 352 198 C358 186, 366 194, 366 208 C366 220, 359 226, 352 226 C345 226, 338 220, 338 208 Z"
            fill="var(--garden-petal-tulip)"
          />
        </g>

        {/* Center small sprouts */}
        <g opacity="0.9">
          <path
            d="M668 292 Q668 272 670 258"
            stroke="var(--garden-flora-2)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M669 264 C656 254, 650 258, 652 266 C658 270, 665 270, 669 266 Z"
            fill="var(--garden-flora-1)"
          />
          <path
            d="M670 262 C682 250, 688 254, 686 263 C680 268, 674 267, 670 264 Z"
            fill="var(--garden-flora-1)"
          />

          <path
            d="M782 296 Q784 278 784 266"
            stroke="var(--garden-flora-2)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M784 270 C773 262, 768 266, 771 273 C776 276, 781 275, 784 272 Z"
            fill="var(--garden-flora-1)"
          />
          <path
            d="M784 268 C795 258, 800 263, 797 271 C792 275, 787 274, 784 270 Z"
            fill="var(--garden-flora-1)"
          />
        </g>

        {/* Right botanical cluster: Cactus, Sunflower, Tropical leaf */}
        <g>
          <rect
            x="1088"
            y="218"
            width="20"
            height="68"
            rx="10"
            fill="var(--garden-flora-2)"
          />
          <path
            d="M1088 252 H1078 C1074 252 1072 249 1072 245 V234 C1072 230 1075 227 1079 227 C1083 227 1085 230 1085 234 V241 H1088"
            fill="var(--garden-flora-2)"
          />
          <path
            d="M1108 242 H1117 C1121 242 1123 239 1123 235 V225 C1123 221 1120 218 1116 218 C1112 218 1110 221 1110 225 V232 H1108"
            fill="var(--garden-flora-2)"
          />
        </g>

        {/* Sunflower */}
        <g className="garden-sway" style={{ animationDelay: "0.7s" }}>
          <path
            d="M1214 286 Q1210 224 1218 164"
            stroke="var(--garden-flora-2)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M1213 246 C1188 238, 1180 224, 1188 214 C1202 220, 1210 232, 1213 246 Z"
            fill="var(--garden-flora-1)"
          />
          <path
            d="M1214 226 C1238 216, 1246 202, 1236 194 C1224 202, 1217 214, 1214 226 Z"
            fill="var(--garden-flora-1)"
          />
          <g transform="translate(1218 156)">
            <ellipse cx="0" cy="-22" rx="6" ry="13" fill="var(--garden-petal-sun)" />
            <ellipse cx="0" cy="22" rx="6" ry="13" fill="var(--garden-petal-sun)" />
            <ellipse cx="-22" cy="0" rx="13" ry="6" fill="var(--garden-petal-sun)" />
            <ellipse cx="22" cy="0" rx="13" ry="6" fill="var(--garden-petal-sun)" />
            <ellipse cx="-16" cy="-16" rx="6" ry="12" transform="rotate(-45 -16 -16)" fill="var(--garden-petal-sun)" opacity="0.92" />
            <ellipse cx="16" cy="-16" rx="6" ry="12" transform="rotate(45 16 -16)" fill="var(--garden-petal-sun)" opacity="0.92" />
            <ellipse cx="-16" cy="16" rx="6" ry="12" transform="rotate(45 -16 16)" fill="var(--garden-petal-sun)" opacity="0.92" />
            <ellipse cx="16" cy="16" rx="6" ry="12" transform="rotate(-45 16 16)" fill="var(--garden-petal-sun)" opacity="0.92" />
            <circle cx="0" cy="0" r="13" fill="#4a3219" />
            <circle cx="0" cy="0" r="9" fill="#634222" opacity="0.7" />
          </g>
        </g>

        {/* Broad tropical foliage accent on far right */}
        <g className="garden-sway" style={{ animationDelay: "1.8s" }}>
          <path
            d="M1336 290 C1330 236, 1344 196, 1384 166"
            stroke="var(--garden-flora-2)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M1384 166 C1352 162, 1326 184, 1328 214 C1356 226, 1396 208, 1404 176 C1398 170, 1391 167, 1384 166 Z"
            fill="var(--garden-flora-1)"
          />
        </g>

        {/* Foreground ground & soil band */}
        <path
          d="M0 282 C260 256, 540 296, 860 274 C1120 256, 1300 282, 1440 268 L1440 340 L0 340 Z"
          fill="var(--garden-hill-front)"
        />
        <path
          d="M0 308 C320 294, 660 322, 1020 302 C1220 292, 1340 304, 1440 298 L1440 340 L0 340 Z"
          fill="var(--garden-soil)"
        />
      </svg>
    </div>
  );
}