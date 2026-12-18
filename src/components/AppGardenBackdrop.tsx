// src/components/AppGardenBackdrop.tsx
export function AppGardenBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Sky gradient */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          background:
            "linear-gradient(180deg, var(--garden-sky-top) 0%, var(--bg) 52%, var(--garden-sky-bottom) 100%)",
        }}
      />

      {/* Ambient sun / canopy glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 45% at 78% 8%, var(--garden-glow), transparent 70%)",
        }}
      />

      {/* ================= LEFT MARGIN: VINE & PERCHED SONGBIRDS ================= */}
      <svg
        viewBox="0 0 180 260"
        className="fixed left-0 top-16 hidden h-60 w-40 xl:block"
        fill="none"
      >
        {/* Curved branch */}
        <path
          d="M -6 46 Q 58 54 118 96"
          stroke="var(--garden-flora-2)"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M 36 55 Q 60 88 86 114"
          stroke="var(--garden-flora-2)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Leaves */}
        <ellipse cx="22" cy="38" rx="13" ry="5.5" fill="var(--garden-flora-1)" transform="rotate(-24 22 38)" />
        <ellipse cx="56" cy="45" rx="14" ry="6" fill="var(--garden-flora-1)" transform="rotate(-16 56 45)" />
        <ellipse cx="98" cy="68" rx="13" ry="5.5" fill="var(--garden-flora-2)" transform="rotate(-8 98 68)" />
        <ellipse cx="120" cy="96" rx="12" ry="5" fill="var(--garden-flora-1)" transform="rotate(20 120 96)" />
        <ellipse cx="62" cy="90" rx="11" ry="5" fill="var(--garden-flora-1)" transform="rotate(36 62 90)" />

        {/* Cute Bird 1 */}
        <g transform="translate(66 53)" className="garden-sway">
          <path d="M -12 2 L -21 -4 L -18 5 Z" fill="var(--garden-flora-2)" />
          <ellipse cx="0" cy="0" rx="12" ry="9.5" fill="var(--garden-flora-1)" />
          <path
            d="M -3 7 C 4 10, 11 5, 11 -1 C 6 1, 2 3, -3 7 Z"
            fill="var(--cta)"
            opacity="0.9"
          />
          <path
            d="M -6 -1 C -2 -6, 5 -4, 6 2 C 2 5, -4 4, -6 -1 Z"
            fill="var(--garden-flora-2)"
          />
          <circle cx="7" cy="-3" r="1.6" fill="var(--hero-heading)" />
          <circle cx="7.5" cy="-3.6" r="0.55" fill="#ffffff" />
          <path d="M 11.5 -2.5 L 17 -1 L 11.5 0.5 Z" fill="var(--cta)" />
          <path d="M -2 9 L -2 13 M 3 9 L 3 13" stroke="var(--garden-flora-2)" strokeWidth="1.4" strokeLinecap="round" />
        </g>

        {/* Cute Bird 2 */}
        <g transform="translate(98 67) scale(0.84)" className="garden-sway">
          <path d="M 12 2 L 21 -4 L 18 5 Z" fill="var(--garden-flora-2)" />
          <ellipse cx="0" cy="0" rx="11.5" ry="9" fill="var(--garden-flora-1)" />
          <path
            d="M 3 7 C -4 10, -11 5, -11 -1 C -6 1, -2 3, 3 7 Z"
            fill="var(--garden-petal-tulip)"
            opacity="0.9"
          />
          <circle cx="-7" cy="-3" r="1.6" fill="var(--hero-heading)" />
          <circle cx="-7.5" cy="-3.6" r="0.55" fill="#ffffff" />
          <path d="M -11.5 -2.5 L -17 -1 L -11.5 0.5 Z" fill="var(--cta)" />
          <path d="M -3 9 L -3 13 M 2 9 L 2 13" stroke="var(--garden-flora-2)" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </svg>

      {/* ================= RIGHT MARGIN: MOON/CLOUDS & GLIDING BIRDS ================= */}
      <svg
        viewBox="0 0 180 260"
        className="fixed right-0 top-16 hidden h-60 w-40 xl:block"
        fill="none"
      >
        {/* Daylight cloud */}
        <g className="theme-show-light" fill="#ffffff" opacity="0.72">
          <path d="M 38 64 Q 48 46 68 50 Q 82 36 102 52 Q 120 52 124 66 Q 126 76 112 78 L 42 78 Q 28 76 38 64 Z" />
        </g>

        {/* Night crescent moon & stars */}
        <g className="theme-show-dark">
          <path
            d="M 118 36 A 20 20 0 1 0 134 68 A 15 15 0 1 1 118 36 Z"
            fill="#e2e8f0"
            opacity="0.55"
          />
          <circle cx="68" cy="42" r="1.6" fill="#e2e8f0" opacity="0.6" />
          <circle cx="44" cy="76" r="1.3" fill="#e2e8f0" opacity="0.45" />
          <circle cx="152" cy="84" r="1.5" fill="#e2e8f0" opacity="0.55" />
        </g>

        {/* Hanging foliage */}
        <path
          d="M 186 38 Q 126 52 84 88"
          stroke="var(--garden-flora-2)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <ellipse cx="152" cy="44" rx="14" ry="6" fill="var(--garden-flora-1)" transform="rotate(20 152 44)" />
        <ellipse cx="118" cy="58" rx="13" ry="5.5" fill="var(--garden-flora-2)" transform="rotate(14 118 58)" />
        <ellipse cx="88" cy="80" rx="12" ry="5" fill="var(--garden-flora-1)" transform="rotate(-12 88 80)" />

        {/* Gliding birds */}
        <g stroke="var(--garden-flora-1)" strokeWidth="2.3" strokeLinecap="round" opacity="0.85">
          <path d="M 28 124 Q 38 112 48 123 Q 58 112 68 124" />
          <path d="M 74 106 Q 82 96 90 105 Q 98 96 106 106" strokeWidth="2" />
          <path d="M 52 148 Q 59 140 66 147 Q 73 140 80 148" strokeWidth="1.8" />
        </g>
      </svg>

      {/* ================= FLOATING POLLEN / FIREFLIES ================= */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="fixed inset-0 h-full w-full"
      >
        <g fill="var(--garden-mote)">
          <circle cx="48" cy="360" r="3" className="garden-mote" />
          <circle cx="1392" cy="330" r="3" className="garden-mote" style={{ animationDelay: "1.3s" }} />
          <circle cx="42" cy="540" r="2.6" className="garden-mote" style={{ animationDelay: "2.5s" }} />
          <circle cx="1396" cy="520" r="2.8" className="garden-mote" style={{ animationDelay: "3.7s" }} />
        </g>
      </svg>

      {/* ================= BOTTOM ROLLING BUSHES, PLANTS & FLOWERS ================= */}
      <div className="fixed inset-x-0 bottom-0 h-40 sm:h-48">
        {/* Full-width scalloped hedgerow & bushes */}
        <svg
          viewBox="0 0 1440 210"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          {/* Back bush layer */}
          <path
            d="M 0 210 L 0 88 Q 65 36 135 80 Q 210 28 295 78 Q 380 40 465 84 Q 555 44 645 86 Q 735 42 825 84 Q 915 38 1005 82 Q 1095 30 1185 78 Q 1270 34 1355 78 Q 1405 52 1440 72 L 1440 210 Z"
            fill="var(--garden-hill-back)"
          />
          {/* Mid bush layer */}
          <path
            d="M 0 210 L 0 120 Q 80 70 170 114 Q 260 64 355 116 Q 455 78 555 122 Q 660 82 765 124 Q 875 78 980 122 Q 1085 70 1190 114 Q 1285 64 1375 110 Q 1415 90 1440 104 L 1440 210 Z"
            fill="var(--garden-hill-mid)"
          />
          {/* Front meadow strip */}
          <path
            d="M 0 210 L 0 156 Q 160 134 320 158 Q 490 136 660 160 Q 840 136 1010 160 Q 1190 134 1350 156 Q 1400 146 1440 152 L 1440 210 Z"
            fill="var(--garden-hill-front)"
          />
        </svg>

        {/* Bottom-left botanical cluster + hopping bird */}
        <svg
          viewBox="0 0 420 190"
          className="absolute bottom-0 left-0 h-40 w-80 sm:h-48 sm:w-96"
          fill="none"
        >
          {/* Fern fronds */}
          <g className="garden-sway">
            <path d="M 52 185 Q 24 142 -4 120" stroke="var(--garden-flora-1)" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 52 185 Q 78 138 104 114" stroke="var(--garden-flora-1)" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 52 185 Q 48 134 42 98" stroke="var(--garden-flora-2)" strokeWidth="3.2" strokeLinecap="round" />
            <ellipse cx="26" cy="148" rx="10" ry="4" fill="var(--garden-flora-1)" transform="rotate(-35 26 148)" />
            <ellipse cx="10" cy="134" rx="9" ry="3.5" fill="var(--garden-flora-1)" transform="rotate(-40 10 134)" />
            <ellipse cx="76" cy="144" rx="10" ry="4" fill="var(--garden-flora-1)" transform="rotate(35 76 144)" />
            <ellipse cx="92" cy="130" rx="9" ry="3.5" fill="var(--garden-flora-1)" transform="rotate(40 92 130)" />
          </g>

          {/* Blooming sunflower */}
          <g className="garden-sway">
            <path d="M 128 188 V 96" stroke="var(--garden-flora-2)" strokeWidth="3.4" strokeLinecap="round" />
            <ellipse cx="117" cy="140" rx="11" ry="5" fill="var(--garden-flora-1)" transform="rotate(-25 117 140)" />
            <ellipse cx="139" cy="128" rx="11" ry="5" fill="var(--garden-flora-1)" transform="rotate(25 139 128)" />
            <g transform="translate(128 88)">
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-13"
                  rx="3.2"
                  ry="7"
                  fill="var(--garden-petal-sun)"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle cx="0" cy="0" r="8" fill="var(--garden-soil)" />
            </g>
          </g>

          {/* Coral tulips & lavender */}
          <path d="M 184 188 V 124" stroke="var(--garden-flora-2)" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M 176 126 C 175 115 181 109 184 113 C 187 109 193 115 192 126 C 191 132 177 132 176 126 Z"
            fill="var(--garden-petal-tulip)"
          />

          <path d="M 218 188 V 118" stroke="var(--garden-flora-2)" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="218" cy="118" rx="4" ry="5.5" fill="var(--garden-petal-lavender)" />
          <ellipse cx="218" cy="109" rx="3.4" ry="5" fill="var(--garden-petal-lavender)" />

          {/* Cute little bird perched on the meadow mound */}
          <g transform="translate(292 138)">
            <path d="M -11 2 L -19 -3 L -17 4 Z" fill="var(--garden-flora-2)" />
            <ellipse cx="0" cy="0" rx="10.5" ry="8.5" fill="var(--garden-flora-1)" />
            <path
              d="M -2 7 C 4 9, 10 5, 10 -1 C 6 1, 2 2, -2 7 Z"
              fill="var(--garden-petal-tulip)"
              opacity="0.9"
            />
            <circle cx="6" cy="-3" r="1.4" fill="var(--hero-heading)" />
            <path d="M 10 -2.5 L 15 -1.2 L 10 0.4 Z" fill="var(--cta)" />
            <path d="M -2 8 L -2 12 M 2 8 L 2 12" stroke="var(--garden-flora-2)" strokeWidth="1.4" strokeLinecap="round" />
          </g>

          {/* Grass tufts */}
          <g stroke="var(--garden-flora-2)" strokeWidth="2.4" strokeLinecap="round">
            <path d="M 152 188 L 146 160 M 158 188 L 163 156 M 165 188 L 172 163" />
            <path d="M 254 188 L 248 162 M 262 188 L 266 158 M 269 188 L 276 164" />
          </g>
        </svg>

        {/* Bottom-right botanical cluster + perched bird */}
        <svg
          viewBox="0 0 420 190"
          className="absolute bottom-0 right-0 h-40 w-80 sm:h-48 sm:w-96"
          fill="none"
        >
          {/* Cute little golden-breasted bird perched on bush */}
          <g transform="translate(125 134)">
            <path d="M 11 2 L 19 -3 L 17 4 Z" fill="var(--garden-flora-2)" />
            <ellipse cx="0" cy="0" rx="10.5" ry="8.5" fill="var(--garden-flora-1)" />
            <path
              d="M 2 7 C -4 9, -10 5, -10 -1 C -6 1, -2 2, 2 7 Z"
              fill="var(--cta)"
              opacity="0.9"
            />
            <circle cx="-6" cy="-3" r="1.4" fill="var(--hero-heading)" />
            <path d="M -10 -2.5 L -15 -1.2 L -10 0.4 Z" fill="var(--cta)" />
            <path d="M -2 8 L -2 12 M 2 8 L 2 12" stroke="var(--garden-flora-2)" strokeWidth="1.4" strokeLinecap="round" />
          </g>

          {/* Lavender & tulip pair */}
          <path d="M 218 188 V 120" stroke="var(--garden-flora-2)" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="218" cy="120" rx="4" ry="5.5" fill="var(--garden-petal-lavender)" />
          <ellipse cx="218" cy="111" rx="3.4" ry="5" fill="var(--garden-petal-lavender)" />

          <path d="M 252 188 V 118" stroke="var(--garden-flora-2)" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M 244 120 C 243 109 249 103 252 107 C 255 103 261 109 260 120 C 259 126 245 126 244 120 Z"
            fill="var(--garden-petal-tulip)"
          />

          {/* Broad tropical leaves & golden daisy */}
          <g className="garden-sway">
            <path d="M 338 188 Q 316 144 300 110" stroke="var(--garden-flora-2)" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M 338 188 Q 362 140 382 108" stroke="var(--garden-flora-2)" strokeWidth="3.4" strokeLinecap="round" />
            <ellipse cx="300" cy="108" rx="18" ry="11" fill="var(--garden-flora-1)" transform="rotate(-28 300 108)" />
            <ellipse cx="382" cy="106" rx="18" ry="11" fill="var(--garden-flora-1)" transform="rotate(26 382 106)" />

            {/* Golden daisy */}
            <path d="M 342 188 V 122" stroke="var(--garden-flora-2)" strokeWidth="3" strokeLinecap="round" />
            <g transform="translate(342 116)">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-10"
                  rx="3"
                  ry="6"
                  fill="var(--garden-petal-sun)"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle cx="0" cy="0" r="5.5" fill="var(--garden-soil)" />
            </g>
          </g>

          {/* Grass tufts */}
          <g stroke="var(--garden-flora-2)" strokeWidth="2.4" strokeLinecap="round">
            <path d="M 186 188 L 180 162 M 193 188 L 198 158 M 200 188 L 207 164" />
            <path d="M 292 188 L 286 160 M 299 188 L 304 156 M 306 188 L 313 163" />
          </g>
        </svg>
      </div>
    </div>
  );
}