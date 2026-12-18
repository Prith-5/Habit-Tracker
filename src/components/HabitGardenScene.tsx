"use client";

import { useId, useState } from "react";
import {
  STAGE_LABELS,
  getSeedById,
  type PlantStage,
  type PlantState,
} from "@/lib/game";
import { Plant } from "./Plant";

interface HabitGardenSceneProps {
  plantType: string;
  stage: PlantStage;
  state: PlantState;
  wateredToday: boolean;
  rainDayProtected?: boolean;
  justWatered?: boolean;
}

export function HabitGardenScene({
  plantType,
  stage,
  state,
  wateredToday,
  rainDayProtected = false,
  justWatered = false,
}: HabitGardenSceneProps) {
  const [peekFullBloom, setPeekFullBloom] = useState(false);
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");

  const seed = getSeedById(plantType);
  const seedName = seed?.name ?? plantType;

  const isDead = state === "dead";
  const isDying = state === "dying";
  const isThirsty = state === "thirsty";
  const isDry = isThirsty || isDying || isDead;
  const isBlooming =
    !isDead && (stage === "bloom" || stage === "fully_grown");
  const isThriving = !isDry && (wateredToday || isBlooming);

  const canPeek = !isDead && stage !== "fully_grown";
  const displayedStage: PlantStage =
    canPeek && peekFullBloom ? "fully_grown" : stage;
  const displayedState: PlantState =
    canPeek && peekFullBloom ? "growing" : state;

  // Species biome accents
  const isLotus = plantType === "lotus";
  const isCactus = plantType === "cactus";
  const isSakura = plantType === "sakura";
  const showSakuraPetals =
    isSakura &&
    !isDead &&
    (displayedStage === "bud" ||
      displayedStage === "bloom" ||
      displayedStage === "fully_grown");
  const showRain = rainDayProtected && !isDead;

  // Biome soil colors
  const soilRimDark = isCactus
    ? "#7c5e3a"
    : isLotus
      ? "#243b42"
      : isDry
        ? "#4d3e30"
        : "#403126";
  const soilRimLight = isCactus
    ? "#cfa46e"
    : isLotus
      ? "#5f8f94"
      : isDry
        ? "#94785c"
        : "#7c5b43";
  const soilMainDark = isCactus
    ? "#654a2b"
    : isLotus
      ? "#1b2f36"
      : isDry
        ? "#3d3024"
        : "#31231a";
  const soilMainLight = isCactus
    ? "#bd9058"
    : isLotus
      ? "#4e7c82"
      : isDry
        ? "#80654c"
        : "#664a36";

  return (
    <div className="relative flex min-h-[275px] w-full flex-col justify-between overflow-hidden border-b border-[var(--border)] bg-[#141d18] lg:min-h-[310px] lg:border-b-0 lg:border-r">
      {/* Illustrated garden backdrop */}
      <svg
        viewBox="0 0 400 280"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`skyDark-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={
                isDead
                  ? "#2d2a32"
                  : showRain
                    ? "#253447"
                    : isCactus
                      ? "#47353c"
                      : isDry
                        ? "#43363b"
                        : "#38364a"
              }
            />
            <stop
              offset="55%"
              stopColor={
                isDead
                  ? "#3a363f"
                  : showRain
                    ? "#33475e"
                    : isCactus
                      ? "#614541"
                      : isDry
                        ? "#544245"
                        : "#4a465c"
              }
            />
            <stop
              offset="100%"
              stopColor={
                isDead
                  ? "#2b2930"
                  : showRain
                    ? "#263647"
                    : isCactus
                      ? "#4a3833"
                      : isDry
                        ? "#3d3135"
                        : "#343242"
              }
            />
          </linearGradient>

          <linearGradient id={`skyLight-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={
                isDead
                  ? "#d6d3d1"
                  : showRain
                    ? "#b7cddc"
                    : isCactus
                      ? "#f5d7b0"
                      : isDry
                        ? "#f5e3c8"
                        : "#bfe0d0"
              }
            />
            <stop
              offset="60%"
              stopColor={
                isDead
                  ? "#e7e5e4"
                  : showRain
                    ? "#d7e5ef"
                    : isCactus
                      ? "#fae8cd"
                      : isDry
                        ? "#faeed9"
                        : "#e2efe5"
              }
            />
            <stop
              offset="100%"
              stopColor={
                isDead
                  ? "#d6d3d1"
                  : showRain
                    ? "#c7dae6"
                    : isCactus
                      ? "#f0d9b5"
                      : isDry
                        ? "#efe0c9"
                        : "#cfe3d5"
              }
            />
          </linearGradient>

          <radialGradient id={`vitalityGlow-${uid}`} cx="50%" cy="46%" r="50%">
            <stop
              offset="0%"
              stopColor={
                showRain
                  ? "#7dd3fc"
                  : isSakura
                    ? "#fbcfe8"
                    : isThriving
                      ? "#fde68a"
                      : "#e2e8f0"
              }
              stopOpacity={isThriving || showRain ? "0.26" : "0.1"}
            />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sky */}
        <rect
          width="400"
          height="280"
          fill={`url(#skyDark-${uid})`}
          className="theme-show-dark"
        />
        <rect
          width="400"
          height="280"
          fill={`url(#skyLight-${uid})`}
          className="theme-show-light"
        />

        {/* Sunbeams / warm sun in light mode when thriving and not raining */}
        {isThriving && !showRain && (
          <g className="theme-show-light">
            <circle cx="336" cy="42" r="24" fill="#fde047" opacity="0.72" />
            <circle cx="336" cy="42" r="46" fill="#fef08a" opacity="0.32" />
            <polygon
              points="336,42 150,200 255,200"
              fill="#fef9c3"
              opacity="0.18"
            />
          </g>
        )}

        {/* Stars & golden fireflies in dark mode */}
        <g className="theme-show-dark">
          <circle cx="54" cy="32" r="1.2" fill="#e2e8f0" opacity="0.55" />
          <circle cx="132" cy="22" r="1" fill="#e2e8f0" opacity="0.4" />
          <circle cx="298" cy="30" r="1.3" fill="#e2e8f0" opacity="0.5" />
          {isThriving && !showRain && (
            <>
              <circle cx="118" cy="112" r="2.2" fill="#fde047" opacity="0.8" />
              <circle cx="282" cy="98" r="2" fill="#fde047" opacity="0.75" />
              <circle cx="144" cy="78" r="1.6" fill="#fef08a" opacity="0.65" />
              <circle cx="264" cy="126" r="1.8" fill="#fde047" opacity="0.7" />
            </>
          )}
        </g>

        {/* Soft rain clouds when Rain Day is active */}
        {showRain && (
          <g opacity="0.45">
            <ellipse cx="120" cy="44" rx="52" ry="16" fill="#94a3b8" />
            <ellipse cx="152" cy="38" rx="34" ry="14" fill="#94a3b8" />
            <ellipse cx="278" cy="48" rx="48" ry="15" fill="#94a3b8" />
          </g>
        )}

        {/* Distant rolling hills */}
        <path
          d="M 0 112 Q 70 86 155 104 Q 250 120 315 80 Q 365 56 400 76 L 400 170 L 0 170 Z"
          className="theme-show-dark"
          fill={
            isDead
              ? "#3d3b42"
              : isCactus
                ? "#594338"
                : isDry
                  ? "#52474b"
                  : "#4a4859"
          }
        />
        <path
          d="M 0 112 Q 70 86 155 104 Q 250 120 315 80 Q 365 56 400 76 L 400 170 L 0 170 Z"
          className="theme-show-light"
          fill={
            isDead
              ? "#bcb8b1"
              : isCactus
                ? "#d9b382"
                : isDry
                  ? "#c9be9f"
                  : "#a9ccb5"
          }
        />

        {/* Scalloped garden hedgerow bushes (soft dunes for Cactus) */}
        <path
          d={
            isCactus
              ? "M -10 190 L -10 156 Q 90 132 195 154 Q 305 130 410 156 L 410 190 Z"
              : "M -10 190 L -10 144 Q 24 126 58 142 Q 98 122 138 142 Q 178 124 218 142 Q 258 122 298 140 Q 338 122 374 140 Q 394 130 410 142 L 410 190 Z"
          }
          className="theme-show-dark"
          fill={
            isDead
              ? "#33312e"
              : isCactus
                ? "#523d2a"
                : isDry
                  ? "#423e2d"
                  : "#2d4436"
          }
        />
        <path
          d={
            isCactus
              ? "M -10 190 L -10 156 Q 90 132 195 154 Q 305 130 410 156 L 410 190 Z"
              : "M -10 190 L -10 144 Q 24 126 58 142 Q 98 122 138 142 Q 178 124 218 142 Q 258 122 298 140 Q 338 122 374 140 Q 394 130 410 142 L 410 190 Z"
          }
          className="theme-show-light"
          fill={
            isDead
              ? "#9c968e"
              : isCactus
                ? "#c99b63"
                : isDry
                  ? "#9e9868"
                  : "#639674"
          }
        />

        {/* Soil bed upper rim */}
        <rect
          x="0"
          y="182"
          width="400"
          height="14"
          className="theme-show-dark"
          fill={soilRimDark}
        />
        <rect
          x="0"
          y="182"
          width="400"
          height="14"
          className="theme-show-light"
          fill={soilRimLight}
        />

        {/* Main soil bed */}
        <rect
          x="0"
          y="194"
          width="400"
          height="86"
          className="theme-show-dark"
          fill={soilMainDark}
        />
        <rect
          x="0"
          y="194"
          width="400"
          height="86"
          className="theme-show-light"
          fill={soilMainLight}
        />

        {/* Winding dirt path (omitted for Lotus pond) */}
        {!isLotus && (
          <>
            <path
              d="M 48 280 Q 132 246 190 202 L 210 202 Q 168 250 112 280 Z"
              className="theme-show-dark"
              fill={isCactus ? "#7d5d38" : isDry ? "#574536" : "#473528"}
            />
            <path
              d="M 48 280 Q 132 246 190 202 L 210 202 Q 168 250 112 280 Z"
              className="theme-show-light"
              fill={isCactus ? "#d4aa74" : isDry ? "#9e7f63" : "#85634a"}
            />
          </>
        )}

        {/* Soft vitality spotlight behind the plant */}
        {!isDead && (
          <circle cx="200" cy="138" r="102" fill={`url(#vitalityGlow-${uid})`} />
        )}

        {/* Species-specific ground base: Lotus pond / Cactus sand mound / Standard soil mound */}
        {isLotus ? (
          <g>
            <ellipse
              cx="200"
              cy="206"
              rx="92"
              ry="20"
              fill={isDead ? "#3c4b4e" : "#155e75"}
              opacity="0.88"
            />
            <ellipse
              cx="200"
              cy="204"
              rx="70"
              ry="13"
              fill={isDead ? "#4e5e61" : "#0e7490"}
              opacity="0.75"
            />
            {!isDead && (
              <>
                <ellipse
                  cx="200"
                  cy="204"
                  rx="48"
                  ry="9"
                  fill="none"
                  stroke="#67e8f9"
                  strokeWidth="1.2"
                  className="animate-pond-ripple"
                />
                <ellipse
                  cx="200"
                  cy="204"
                  rx="34"
                  ry="6.5"
                  fill="none"
                  stroke="#a5f3fc"
                  strokeWidth="1"
                  className="animate-pond-ripple"
                  style={{ animationDelay: "1.4s" }}
                />
              </>
            )}
            {/* Lily pad accent */}
            <ellipse
              cx="148"
              cy="208"
              rx="14"
              ry="4.5"
              fill={isDead ? "#57534e" : "#15803d"}
              opacity="0.85"
            />
            <ellipse
              cx="254"
              cy="205"
              rx="11"
              ry="3.5"
              fill={isDead ? "#57534e" : "#166534"}
              opacity="0.85"
            />
          </g>
        ) : isCactus ? (
          <g>
            <ellipse cx="200" cy="204" rx="54" ry="12" fill="#8c683e" />
            <ellipse cx="200" cy="202" rx="40" ry="7.5" fill="#a87e4d" />
            {/* Small desert pebbles */}
            <ellipse cx="146" cy="212" rx="5" ry="2.5" fill="#9c7a54" />
            <ellipse cx="155" cy="215" rx="3" ry="1.6" fill="#7d5f3f" />
            <ellipse cx="256" cy="210" rx="6" ry="2.6" fill="#9c7a54" />
            <ellipse cx="244" cy="218" rx="3.2" ry="1.8" fill="#7d5f3f" />
          </g>
        ) : (
          <g>
            <ellipse
              cx="200"
              cy="204"
              rx="48"
              ry="11"
              fill={isDry ? "#634c38" : "#4f3626"}
            />
            <ellipse
              cx="200"
              cy="202"
              rx="37"
              ry="7"
              fill={isDry ? "#7a5f47" : "#634532"}
            />
          </g>
        )}

        {/* Actual growth stage plant nested cleanly on the mound (162x162 scale) */}
        <svg
          x="119"
          y="58"
          width="162"
          height="162"
          viewBox="0 0 120 120"
          className={!isDry && !isDead ? "animate-garden-sway" : undefined}
          style={{ transformOrigin: "200px 198px" }}
        >
          <Plant
            plantType={plantType}
            stage={displayedStage}
            state={displayedState}
            showMound={false}
            className="h-full w-full"
          />
        </svg>

        {/* Drifting Sakura petals when blooming */}
        {showSakuraPetals && (
          <g>
            {[
              { cx: 162, cy: 96, delay: "0s" },
              { cx: 214, cy: 84, delay: "0.9s" },
              { cx: 186, cy: 110, delay: "1.8s" },
              { cx: 236, cy: 102, delay: "2.5s" },
              { cx: 148, cy: 122, delay: "3.1s" },
            ].map((petal, idx) => (
              <ellipse
                key={idx}
                cx={petal.cx}
                cy={petal.cy}
                rx="3.4"
                ry="1.8"
                fill="#fbcfe8"
                className="animate-sakura-petal"
                style={{ animationDelay: petal.delay }}
              />
            ))}
          </g>
        )}

        {/* Subtle falling rain streaks when Rain Day protected */}
        {showRain && (
          <g stroke="#bae6fd" strokeWidth="1.3" strokeLinecap="round">
            {[
              { x: 64, y: 58, delay: "0s" },
              { x: 112, y: 42, delay: "0.25s" },
              { x: 164, y: 66, delay: "0.5s" },
              { x: 210, y: 46, delay: "0.15s" },
              { x: 256, y: 60, delay: "0.7s" },
              { x: 304, y: 44, delay: "0.35s" },
              { x: 342, y: 64, delay: "0.85s" },
              { x: 142, y: 102, delay: "0.6s" },
              { x: 238, y: 98, delay: "0.4s" },
            ].map((drop, idx) => (
              <line
                key={idx}
                x1={drop.x}
                y1={drop.y}
                x2={drop.x - 4}
                y2={drop.y + 13}
                className="animate-garden-rain"
                style={{ animationDelay: drop.delay }}
              />
            ))}
          </g>
        )}

        {/* Foreground corner leaves */}
        <path
          d="M -6 226 C 28 216 44 238 30 264 C 14 274 -4 268 -6 226 Z"
          fill={
            isDead
              ? "#4a4640"
              : isCactus
                ? "#5b6e44"
                : isDry
                  ? "#595438"
                  : "#356643"
          }
        />
        <path
          d="M -4 256 C 22 252 38 266 34 284 L -4 284 Z"
          fill={
            isDead
              ? "#5c5750"
              : isCactus
                ? "#6c8252"
                : isDry
                  ? "#6e6846"
                  : "#437d53"
          }
        />
        <path
          d="M 406 226 C 372 216 356 238 370 264 C 386 274 404 268 406 226 Z"
          fill={
            isDead
              ? "#4a4640"
              : isCactus
                ? "#5b6e44"
                : isDry
                  ? "#595438"
                  : "#356643"
          }
        />
        <path
          d="M 404 256 C 378 252 362 266 366 284 L 404 284 Z"
          fill={
            isDead
              ? "#5c5750"
              : isCactus
                ? "#6c8252"
                : isDry
                  ? "#6e6846"
                  : "#437d53"
          }
        />

        {/* Delicate grass blades along bottom edge */}
        {!isCactus && (
          <g
            stroke={isDead ? "#6b655e" : isDry ? "#7a734d" : "#4b8356"}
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
        )}
      </svg>

      {/* Water droplet splash animation overlay */}
      {justWatered && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
        >
          <span className="animate-water-ring absolute h-24 w-24 rounded-full border-2 border-sky-400/80" />
          {[
            { dx: "-34px", dy: "-36px", delay: "0ms" },
            { dx: "0px", dy: "-44px", delay: "40ms" },
            { dx: "34px", dy: "-34px", delay: "75ms" },
            { dx: "-42px", dy: "-10px", delay: "95ms" },
            { dx: "42px", dy: "-12px", delay: "115ms" },
            { dx: "-18px", dy: "-24px", delay: "140ms" },
            { dx: "20px", dy: "-26px", delay: "160ms" },
          ].map((drop, i) => (
            <svg
              key={i}
              viewBox="0 0 12 16"
              className="animate-water-drop absolute h-4 w-3 text-sky-400 drop-shadow"
              style={
                {
                  "--dx": drop.dx,
                  "--dy": drop.dy,
                  animationDelay: drop.delay,
                } as React.CSSProperties
              }
            >
              <path
                d="M6 1 C6 1 11 7.2 11 10.8 C11 13.5 8.8 15.5 6 15.5 C3.2 15.5 1 13.5 1 10.8 C1 7.2 6 1 6 1 Z"
                fill="currentColor"
              />
            </svg>
          ))}
        </div>
      )}

      {/* Top overlay: species badge, Rain Day tag & peek-bloom toggle */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3.5 pt-3">
        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-sm">
            {seedName}
          </span>
          {showRain && (
            <span className="rounded-full border border-sky-400/40 bg-sky-950/65 px-2 py-0.5 text-[10px] font-semibold text-sky-200 backdrop-blur-sm">
              Rain Day
            </span>
          )}
        </div>

        {canPeek ? (
          <button
            type="button"
            onClick={() => setPeekFullBloom((prev) => !prev)}
            className="rounded-full bg-black/50 px-3 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-sm transition hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cta)]"
          >
            {peekFullBloom
              ? `Back to ${STAGE_LABELS[stage]}`
              : "Peek full bloom"}
          </button>
        ) : (
          <span className="rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white/85 backdrop-blur-sm">
            {STAGE_LABELS[stage]}
          </span>
        )}
      </div>

      {/* Bottom caption */}
      <div className="relative z-10 px-3.5 pb-3 text-center">
        <span className="inline-block rounded-full bg-black/45 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-sm">
          {peekFullBloom && canPeek
            ? `Previewing ${seedName} at 30-day full bloom`
            : `Current stage: ${STAGE_LABELS[stage]}`}
        </span>
      </div>
    </div>
  );
}