// src/components/Plant.tsx
import {
  STAGE_LABELS,
  STATE_LABELS,
  getSeedById,
  type PlantStage,
  type PlantState,
} from "@/lib/game";

export interface PlantProps {
  plantType: string;
  stage: PlantStage;
  state: PlantState;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showMound?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlantProps["size"]>, string> = {
  xs: "h-9 w-9",
  sm: "h-16 w-16",
  md: "h-24 w-24",
  lg: "h-36 w-36",
  xl: "h-48 w-48",
};

interface ToneSet {
  stem: string;
  leaf: string;
  leafLight: string;
  leafVein: string;
  moundOuter: string;
  moundInner: string;
  petal: string;
  petalDeep: string;
  center: string;
  centerInner: string;
}

function normalizePlantType(plantType: string): string {
  if (plantType === "fern") return "rose";
  if (plantType === "monstera") return "lotus";
  if (plantType === "moonflower") return "hibiscus";
  return plantType;
}

function getTones(plantType: string, state: PlantState): ToneSet {
  const isDead = state === "dead";
  const isDying = state === "dying";
  const isThirsty = state === "thirsty";

  const stem = isDead
    ? "#6d6055"
    : isDying
      ? "#7f7245"
      : isThirsty
        ? "#61864d"
        : "#4a9255";

  const leaf = isDead
    ? "#7c6f62"
    : isDying
      ? "#948448"
      : isThirsty
        ? "#79a354"
        : "#55a45f";

  const leafLight = isDead
    ? "#94887a"
    : isDying
      ? "#ae9e5c"
      : isThirsty
        ? "#93bb69"
        : "#76bf79";

  const leafVein = isDead
    ? "#594e44"
    : isDying
      ? "#6e6132"
      : "#3c7c48";

  const moundOuter = isDead ? "#443a32" : "#4b3224";
  const moundInner = isDead ? "#55493f" : "#614231";

  const byPlant: Record<
    string,
    { petal: string; petalDeep: string; center: string; centerInner: string }
  > = {
    sunflower: {
      petal: isDying ? "#cfa13d" : "#f6be37",
      petalDeep: isDying ? "#b0842b" : "#e39b24",
      center: "#5c3b1e",
      centerInner: "#432811",
    },
    rose: {
      petal: isDying ? "#c7687c" : "#f43f5e",
      petalDeep: isDying ? "#9f4d5f" : "#be123c",
      center: isDying ? "#e08e9f" : "#fda4af",
      centerInner: isDying ? "#7f1d1d" : "#9f1239",
    },
    tulip: {
      petal: isDying ? "#c67661" : "#eb5a46",
      petalDeep: isDying ? "#a85d4b" : "#d64535",
      center: "#f47e6c",
      centerInner: "#c4392b",
    },
    lavender: {
      petal: isDying ? "#8c7fa3" : "#9681d4",
      petalDeep: isDying ? "#736888" : "#7763bc",
      center: "#b3a1e8",
      centerInner: "#6754a8",
    },
    cactus: {
      petal: isDying ? "#c47c90" : "#f06896",
      petalDeep: isDying ? "#a46375" : "#d6497b",
      center: "#fde047",
      centerInner: "#f59e0b",
    },
    sakura: {
      petal: isDying ? "#d8b4c4" : "#fbcfe8",
      petalDeep: isDying ? "#be8ea4" : "#f472b6",
      center: isDying ? "#a8446c" : "#db2777",
      centerInner: isDying ? "#caa84c" : "#fde047",
    },
    lotus: {
      petal: isDying ? "#d89cb8" : "#f9a8d4",
      petalDeep: isDying ? "#b87494" : "#ec4899",
      center: isDying ? "#d4b448" : "#fbbf24",
      centerInner: isDying ? "#a17c24" : "#d97706",
    },
    hibiscus: {
      petal: isDying ? "#c86868" : "#ef4444",
      petalDeep: isDying ? "#9e4848" : "#b91c1c",
      center: isDying ? "#7f2d2d" : "#7f1d1d",
      centerInner: isDying ? "#d4b448" : "#fde047",
    },
  };

  const flower = byPlant[plantType] ?? byPlant.sunflower!;

  return {
    stem,
    leaf,
    leafLight,
    leafVein,
    moundOuter,
    moundInner,
    petal: isDead ? "#8a7e72" : flower.petal,
    petalDeep: isDead ? "#6e6459" : flower.petalDeep,
    center: isDead ? "#5c5249" : flower.center,
    centerInner: isDead ? "#463e37" : flower.centerInner,
  };
}

/** Paired opposite botanical leaf along a vertical stem */
function LeafPair({
  y,
  scale = 1,
  t,
}: {
  y: number;
  scale?: number;
  t: ToneSet;
}) {
  return (
    <g transform={`translate(60 ${y}) scale(${scale})`}>
      {/* Left leaf */}
      <path
        d="M -1 0 C -8 -2, -16 -9, -15 -13 C -9 -14, -2 -7, -1 0 Z"
        fill={t.leaf}
      />
      <path
        d="M -2 -1 C -7 -4, -11 -8, -13 -11"
        stroke={t.leafVein}
        strokeWidth="0.9"
        strokeLinecap="round"
        fill="none"
      />
      {/* Right leaf */}
      <path
        d="M 1 0 C 8 -2, 16 -9, 15 -13 C 9 -14, 2 -7, 1 0 Z"
        fill={t.leafLight}
      />
      <path
        d="M 2 -1 C 7 -4, 11 -8, 13 -11"
        stroke={t.leafVein}
        strokeWidth="0.9"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

/** Sunflower bloom head rendered at (cx, cy) */
function SunflowerHead({
  cx,
  cy,
  scale = 1,
  t,
}: {
  cx: number;
  cy: number;
  scale?: number;
  t: ToneSet;
}) {
  const angles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {angles.map((angle, i) => (
        <ellipse
          key={angle}
          cx="0"
          cy="-15"
          rx="3.4"
          ry="7.5"
          fill={i % 2 === 0 ? t.petal : t.petalDeep}
          transform={`rotate(${angle})`}
        />
      ))}
      <circle cx="0" cy="0" r="10" fill={t.center} />
      <circle cx="0" cy="0" r="7" fill={t.centerInner} opacity="0.7" />
      <circle cx="-2.5" cy="-2" r="1" fill="#8b5e34" opacity="0.65" />
      <circle cx="2.5" cy="-1.5" r="1" fill="#8b5e34" opacity="0.65" />
      <circle cx="0" cy="2.5" r="1" fill="#8b5e34" opacity="0.65" />
    </g>
  );
}

/** Layered crimson rose head rendered at (cx, cy) */
function RoseHead({
  cx,
  cy,
  scale = 1,
  t,
}: {
  cx: number;
  cy: number;
  scale?: number;
  t: ToneSet;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {/* Green calyx sepals */}
      <path d="M -10 11 L 0 5 L 10 11 L 0 14 Z" fill={t.stem} />
      {/* Outer deep petals */}
      <ellipse cx="-8" cy="1" rx="7.5" ry="9.5" fill={t.petalDeep} />
      <ellipse cx="8" cy="1" rx="7.5" ry="9.5" fill={t.petalDeep} />
      <ellipse cx="0" cy="4" rx="10" ry="8.5" fill={t.petal} />
      {/* Mid cupped petals */}
      <ellipse cx="-4.5" cy="-2" rx="6.5" ry="7.8" fill={t.petal} />
      <ellipse cx="4.5" cy="-2" rx="6.5" ry="7.8" fill={t.petal} />
      {/* Inner rose heart & spiral */}
      <circle cx="0" cy="-3" r="6" fill={t.center} />
      <path
        d="M -2.5 -3 C -2.5 -5.5, 2.5 -5.5, 2.5 -3 C 2.5 -0.5, -1.5 0.5, -1.5 -2"
        stroke={t.centerInner}
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

/** 5-petal cherry blossom head rendered at (cx, cy) */
function SakuraBlossom({
  cx,
  cy,
  scale = 1,
  t,
}: {
  cx: number;
  cy: number;
  scale?: number;
  t: ToneSet;
}) {
  const angles = [0, 72, 144, 216, 288];
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {angles.map((angle, i) => (
        <ellipse
          key={angle}
          cx="0"
          cy="-6.5"
          rx="3.8"
          ry="6"
          fill={i % 2 === 0 ? t.petal : t.petalDeep}
          transform={`rotate(${angle})`}
        />
      ))}
      <circle cx="0" cy="0" r="2.8" fill={t.center} />
      <circle cx="0" cy="0" r="1.2" fill={t.centerInner} />
    </g>
  );
}

/** Multi-layered sacred lotus blossom rendered at (cx, cy) */
function LotusHead({
  cx,
  cy,
  scale = 1,
  t,
}: {
  cx: number;
  cy: number;
  scale?: number;
  t: ToneSet;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {/* Outer wide petals */}
      <ellipse
        cx="-14"
        cy="4"
        rx="8.5"
        ry="4.5"
        fill={t.petalDeep}
        transform="rotate(-22 -14 4)"
      />
      <ellipse
        cx="14"
        cy="4"
        rx="8.5"
        ry="4.5"
        fill={t.petalDeep}
        transform="rotate(22 14 4)"
      />
      {/* Mid cupped petals */}
      <ellipse
        cx="-9.5"
        cy="0"
        rx="6.8"
        ry="10.5"
        fill={t.petal}
        transform="rotate(-28 -9.5 0)"
      />
      <ellipse
        cx="9.5"
        cy="0"
        rx="6.8"
        ry="10.5"
        fill={t.petal}
        transform="rotate(28 9.5 0)"
      />
      {/* Inner upright petals */}
      <ellipse
        cx="-4.8"
        cy="-2.5"
        rx="5.5"
        ry="11"
        fill={t.petal}
        transform="rotate(-12 -4.8 -2.5)"
      />
      <ellipse
        cx="4.8"
        cy="-2.5"
        rx="5.5"
        ry="11"
        fill={t.petal}
        transform="rotate(12 4.8 -2.5)"
      />
      {/* Center petal & golden seed pod */}
      <ellipse cx="0" cy="-4" rx="5" ry="12" fill={t.petal} />
      <circle cx="0" cy="-6.5" r="2.4" fill={t.center} />
      <circle cx="0" cy="-6.5" r="1.1" fill={t.centerInner} />
    </g>
  );
}

/** 5-petaled tropical hibiscus head with prominent stamen column */
function HibiscusHead({
  cx,
  cy,
  scale = 1,
  t,
}: {
  cx: number;
  cy: number;
  scale?: number;
  t: ToneSet;
}) {
  const angles = [0, 72, 144, 216, 288];
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {angles.map((angle, i) => (
        <ellipse
          key={angle}
          cx="0"
          cy="-9.5"
          rx="8"
          ry="10"
          fill={i % 2 === 0 ? t.petal : t.petalDeep}
          transform={`rotate(${angle})`}
        />
      ))}
      {/* Deep crimson eye */}
      <circle cx="0" cy="0" r="5.5" fill={t.center} />
      {/* Curved staminal column with golden pollen */}
      <path
        d="M 0 0 Q 6 -8 11.5 -15.5"
        stroke={t.petal}
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="11.5" cy="-15.5" r="2" fill={t.centerInner} />
      <circle cx="9.2" cy="-13.5" r="1.4" fill={t.centerInner} />
      <circle cx="13" cy="-13.5" r="1.4" fill={t.centerInner} />
    </g>
  );
}

function renderSeed(plantType: string, t: ToneSet) {
  const seedFill =
    plantType === "rose"
      ? "#881337"
      : plantType === "sakura" || plantType === "lotus"
        ? "#9d174d"
        : plantType === "hibiscus"
          ? "#991b1b"
          : plantType === "cactus"
            ? t.leaf
            : "#8c6239";

  const highlight =
    plantType === "rose"
      ? "#fb7185"
      : plantType === "sakura" || plantType === "lotus"
        ? "#fbcfe8"
        : plantType === "hibiscus"
          ? "#fca5a5"
          : plantType === "cactus"
            ? t.leafLight
            : "#b78b5e";

  return (
    <g>
      <ellipse cx="60" cy="100" rx="5.5" ry="4" fill={seedFill} />
      <ellipse
        cx="58.5"
        cy="98.8"
        rx="2"
        ry="1.1"
        fill={highlight}
        opacity="0.6"
      />
    </g>
  );
}

function renderDead(t: ToneSet) {
  return (
    <g>
      <path
        d="M 60 104 Q 57 86 67 74 Q 73 67 78 72"
        stroke={t.stem}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <ellipse
        cx="74"
        cy="78"
        rx="6"
        ry="2.3"
        fill={t.leaf}
        transform="rotate(35 74 78)"
      />
      <ellipse
        cx="52"
        cy="93"
        rx="5.5"
        ry="2.2"
        fill={t.leafLight}
        transform="rotate(-40 52 93)"
      />
      {/* Fallen dried leaves on soil */}
      <ellipse
        cx="46"
        cy="104"
        rx="5"
        ry="1.8"
        fill={t.leaf}
        transform="rotate(-10 46 104)"
      />
      <ellipse
        cx="72"
        cy="105"
        rx="4.5"
        ry="1.7"
        fill={t.stem}
        transform="rotate(14 72 105)"
      />
    </g>
  );
}

function renderCactus(stage: PlantStage, t: ToneSet) {
  if (stage === "sprout") {
    return (
      <g>
        <circle cx="60" cy="96" r="8" fill={t.leaf} />
        <path
          d="M 60 88 V 104"
          stroke={t.leafVein}
          strokeWidth="1"
          opacity="0.5"
        />
      </g>
    );
  }
  if (stage === "seedling") {
    return (
      <g>
        <rect x="52" y="76" width="16" height="28" rx="8" fill={t.leaf} />
        <path
          d="M 56 79 V 102 M 60 77 V 103 M 64 79 V 102"
          stroke={t.leafVein}
          strokeWidth="1"
          opacity="0.45"
        />
      </g>
    );
  }
  if (stage === "bud") {
    return (
      <g>
        <rect x="50" y="64" width="20" height="40" rx="10" fill={t.leaf} />
        <path
          d="M 55 67 V 102 M 60 65 V 103 M 65 67 V 102"
          stroke={t.leafVein}
          strokeWidth="1.1"
          opacity="0.45"
        />
        <path d="M 55 64 Q 60 54 65 64 Z" fill={t.petalDeep} />
      </g>
    );
  }

  const isFull = stage === "fully_grown";
  return (
    <g>
      {/* Left arm */}
      <path
        d="M 50 82 H 39 C 35 82 34 79 34 75 V 63 C 34 59 37 56 40 56 C 43 56 45 59 45 63 V 72 H 50 Z"
        fill={t.stem}
      />
      {/* Right arm (fully grown) */}
      {isFull && (
        <path
          d="M 70 76 H 80 C 84 76 85 73 85 69 V 59 C 85 55 82 52 79 52 C 76 52 74 55 74 59 V 66 H 70 Z"
          fill={t.leafLight}
        />
      )}
      {/* Main ribbed body */}
      <rect x="49" y="52" width="22" height="52" rx="11" fill={t.leaf} />
      <path
        d="M 54 55 V 102 M 60 53 V 103 M 66 55 V 102"
        stroke={t.leafVein}
        strokeWidth="1.2"
        opacity="0.45"
      />
      {/* Delicate spine dots */}
      {[62, 72, 82, 92].map((y) => (
        <g key={y} fill="#e5f4e6" opacity="0.65">
          <circle cx="54" cy={y} r="0.9" />
          <circle cx="60" cy={y - 3} r="0.9" />
          <circle cx="66" cy={y} r="0.9" />
        </g>
      ))}
      {/* Crown pink cactus flower */}
      <g transform="translate(60 48)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
          <ellipse
            key={angle}
            cx="0"
            cy="-7"
            rx={isFull ? "3.2" : "2.6"}
            ry={isFull ? "6" : "4.8"}
            fill={i % 2 === 0 ? t.petal : t.petalDeep}
            transform={`rotate(${angle})`}
          />
        ))}
        <circle cx="0" cy="0" r="3.2" fill={t.center} />
      </g>
    </g>
  );
}

function renderRose(stage: PlantStage, t: ToneSet) {
  if (stage === "sprout") {
    return (
      <g>
        <path
          d="M 60 104 V 82"
          stroke={t.stem}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <LeafPair y={87} scale={0.85} t={t} />
      </g>
    );
  }
  if (stage === "seedling") {
    return (
      <g>
        <path
          d="M 60 104 V 66"
          stroke={t.stem}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M 58.5 85 L 54.5 83 L 58.5 81 Z" fill={t.stem} />
        <LeafPair y={91} scale={0.95} t={t} />
        <LeafPair y={76} scale={0.82} t={t} />
      </g>
    );
  }
  if (stage === "bud") {
    return (
      <g>
        <path
          d="M 60 104 V 48"
          stroke={t.stem}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path d="M 58.5 86 L 54 84 L 58.5 82 Z" fill={t.stem} />
        <path d="M 61.5 70 L 66 68 L 61.5 66 Z" fill={t.stem} />
        <LeafPair y={92} scale={1} t={t} />
        <LeafPair y={78} scale={0.9} t={t} />
        <LeafPair y={64} scale={0.78} t={t} />
        {/* Furled crimson rosebud */}
        <path
          d="M 54 46 C 53 36, 58 30, 60 28 C 62 30, 67 36, 66 46 Z"
          fill={t.petalDeep}
        />
        <path
          d="M 57 46 C 57 38, 59 32, 60 30 C 61 32, 63 38, 63 46 Z"
          fill={t.petal}
        />
        <path
          d="M 53 46 C 53 51, 67 51, 67 46 C 63 43, 57 43, 53 46 Z"
          fill={t.leaf}
        />
      </g>
    );
  }

  const isFull = stage === "fully_grown";
  return (
    <g>
      <path
        d="M 60 104 V 41"
        stroke={t.stem}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {/* Thorns */}
      <path d="M 58.5 86 L 54 84 L 58.5 82 Z" fill={t.stem} />
      <path d="M 61.5 71 L 66 69 L 61.5 67 Z" fill={t.stem} />
      <path d="M 58.5 55 L 54.5 53 L 58.5 51 Z" fill={t.stem} />

      <LeafPair y={92} scale={1.02} t={t} />
      <LeafPair y={78} scale={0.94} t={t} />
      <LeafPair y={64} scale={0.84} t={t} />

      {/* Secondary side rosebud when fully grown */}
      {isFull && (
        <g>
          <path
            d="M 60 58 Q 49 53 44 45"
            stroke={t.stem}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <RoseHead cx={42} cy={43} scale={0.55} t={t} />
        </g>
      )}

      {/* Primary rose bloom */}
      <RoseHead cx={60} cy={32} scale={isFull ? 1.06 : 0.94} t={t} />
    </g>
  );
}

function renderSakura(stage: PlantStage, state: PlantState, t: ToneSet) {
  const branchColor =
    state === "dead" ? t.stem : state === "dying" ? "#7a5e48" : "#6e4736";

  if (stage === "sprout") {
    return (
      <g>
        <path
          d="M 60 104 Q 58 92 61 82"
          stroke={branchColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse
          cx="54"
          cy="89"
          rx="5.5"
          ry="2.5"
          fill={t.leaf}
          transform="rotate(-30 54 89)"
        />
        <ellipse
          cx="66"
          cy="85"
          rx="5.5"
          ry="2.5"
          fill={t.leafLight}
          transform="rotate(30 66 85)"
        />
      </g>
    );
  }
  if (stage === "seedling") {
    return (
      <g>
        <path
          d="M 60 104 Q 57 86 62 68"
          stroke={branchColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 59 84 Q 50 77 45 70"
          stroke={branchColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse
          cx="50"
          cy="77"
          rx="6"
          ry="2.6"
          fill={t.leaf}
          transform="rotate(-32 50 77)"
        />
        <ellipse
          cx="67"
          cy="74"
          rx="6"
          ry="2.6"
          fill={t.leafLight}
          transform="rotate(28 67 74)"
        />
      </g>
    );
  }
  if (stage === "bud") {
    return (
      <g>
        <path
          d="M 60 104 Q 56 80 62 56 Q 66 44 72 34"
          stroke={branchColor}
          strokeWidth="3.6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 58 76 Q 46 66 39 56"
          stroke={branchColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 61 60 Q 73 52 81 44"
          stroke={branchColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse
          cx="50"
          cy="68"
          rx="6"
          ry="2.6"
          fill={t.leaf}
          transform="rotate(-35 50 68)"
        />
        <ellipse
          cx="70"
          cy="52"
          rx="6"
          ry="2.6"
          fill={t.leafLight}
          transform="rotate(26 70 52)"
        />
        {/* Plump pink sakura buds */}
        <circle cx="72" cy="33" r="4.2" fill={t.petalDeep} />
        <circle cx="39" cy="55" r="3.8" fill={t.petal} />
        <circle cx="81" cy="43" r="3.6" fill={t.petalDeep} />
        <circle cx="62" cy="48" r="3.5" fill={t.petal} />
      </g>
    );
  }

  const isFull = stage === "fully_grown";
  return (
    <g>
      {/* Main cherry blossom branch */}
      <path
        d="M 60 104 Q 56 80 62 56 Q 66 42 73 29"
        stroke={branchColor}
        strokeWidth="3.8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 58 76 Q 45 65 37 54"
        stroke={branchColor}
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 61 59 Q 74 51 83 43"
        stroke={branchColor}
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Fresh leaves */}
      <ellipse
        cx="49"
        cy="68"
        rx="6.2"
        ry="2.6"
        fill={t.leaf}
        transform="rotate(-35 49 68)"
      />
      <ellipse
        cx="71"
        cy="49"
        rx="6.2"
        ry="2.6"
        fill={t.leafLight}
        transform="rotate(28 71 49)"
      />

      {/* Open 5-petal blossoms */}
      <SakuraBlossom cx={73} cy={29} scale={isFull ? 1.05 : 0.95} t={t} />
      <SakuraBlossom cx={37} cy={54} scale={0.92} t={t} />
      <SakuraBlossom cx={83} cy={43} scale={0.88} t={t} />
      <SakuraBlossom cx={61} cy={46} scale={0.94} t={t} />

      {isFull && (
        <>
          <SakuraBlossom cx={51} cy={58} scale={0.82} t={t} />
          <SakuraBlossom cx={72} cy={38} scale={0.8} t={t} />
          {/* Drifting petals */}
          <ellipse
            cx="32"
            cy="72"
            rx="3.2"
            ry="1.8"
            fill={t.petal}
            transform="rotate(-24 32 72)"
          />
          <ellipse
            cx="88"
            cy="64"
            rx="3"
            ry="1.7"
            fill={t.petalDeep}
            transform="rotate(20 88 64)"
          />
        </>
      )}
    </g>
  );
}

function renderLotus(stage: PlantStage, t: ToneSet) {
  if (stage === "sprout") {
    return (
      <g>
        <path
          d="M 60 104 Q 56 91 52 83"
          stroke={t.stem}
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse cx="50" cy="82" rx="10" ry="3.8" fill={t.leaf} />
      </g>
    );
  }
  if (stage === "seedling") {
    return (
      <g>
        <path
          d="M 60 104 Q 47 89 38 79"
          stroke={t.stem}
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 60 104 Q 73 89 82 79"
          stroke={t.stem}
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 60 104 V 69"
          stroke={t.stem}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <ellipse cx="37" cy="79" rx="12" ry="4.4" fill={t.leaf} />
        <ellipse cx="83" cy="79" rx="12" ry="4.4" fill={t.leafLight} />
      </g>
    );
  }
  if (stage === "bud") {
    return (
      <g>
        <path
          d="M 60 104 Q 46 89 36 80"
          stroke={t.stem}
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 60 104 Q 74 89 84 80"
          stroke={t.stem}
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 60 104 V 48"
          stroke={t.stem}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Lily pads */}
        <ellipse cx="35" cy="80" rx="14" ry="4.8" fill={t.leaf} />
        <ellipse cx="85" cy="80" rx="14" ry="4.8" fill={t.leafLight} />
        {/* Pointed pink lotus bud */}
        <path
          d="M 52 48 C 51 36, 56 28, 60 25 C 64 28, 69 36, 68 48 C 65 52, 55 52, 52 48 Z"
          fill={t.petalDeep}
        />
        <path
          d="M 56 49 C 55 38, 58 29, 60 26 C 62 29, 65 38, 64 49 Z"
          fill={t.petal}
        />
      </g>
    );
  }

  const isFull = stage === "fully_grown";
  return (
    <g>
      <path
        d="M 60 104 Q 46 89 35 80"
        stroke={t.stem}
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 60 104 Q 74 89 85 80"
        stroke={t.stem}
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 60 104 V 43"
        stroke={t.stem}
        strokeWidth="3.4"
        strokeLinecap="round"
      />

      {/* Lily pads */}
      <ellipse cx="34" cy="80" rx="15" ry="5" fill={t.leaf} />
      <ellipse cx="34" cy="79.5" rx="11.5" ry="3.4" fill={t.leafLight} />
      <ellipse cx="86" cy="80" rx="15" ry="5" fill={t.leaf} />
      <ellipse cx="86" cy="79.5" rx="11.5" ry="3.4" fill={t.leafLight} />

      {/* Secondary lotus bud when fully grown */}
      {isFull && (
        <g>
          <path
            d="M 60 66 Q 48 60 44 51"
            stroke={t.stem}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 39 51 C 39 44, 42 39, 44 37 C 46 39, 49 44, 49 51 Z"
            fill={t.petalDeep}
          />
        </g>
      )}

      {/* Sacred lotus blossom */}
      <LotusHead cx={60} cy={35} scale={isFull ? 1.08 : 0.96} t={t} />
    </g>
  );
}

function renderHibiscus(stage: PlantStage, t: ToneSet) {
  if (stage === "sprout") {
    return (
      <g>
        <path
          d="M 60 104 V 82"
          stroke={t.stem}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <LeafPair y={86} scale={0.88} t={t} />
      </g>
    );
  }
  if (stage === "seedling") {
    return (
      <g>
        <path
          d="M 60 104 V 66"
          stroke={t.stem}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <LeafPair y={90} scale={0.98} t={t} />
        <LeafPair y={76} scale={0.86} t={t} />
      </g>
    );
  }
  if (stage === "bud") {
    return (
      <g>
        <path
          d="M 60 104 V 48"
          stroke={t.stem}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <LeafPair y={92} scale={1.02} t={t} />
        <LeafPair y={78} scale={0.92} t={t} />
        <LeafPair y={64} scale={0.8} t={t} />
        {/* Twisted scarlet hibiscus bud */}
        <path
          d="M 55 46 C 54 35, 58 28, 61 26 C 64 29, 66 36, 65 46 Z"
          fill={t.petal}
        />
        <path
          d="M 54 46 C 54 51, 66 51, 66 46 C 63 43, 57 43, 54 46 Z"
          fill={t.leaf}
        />
      </g>
    );
  }

  const isFull = stage === "fully_grown";
  return (
    <g>
      <path
        d="M 60 104 V 41"
        stroke={t.stem}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <LeafPair y={92} scale={1.04} t={t} />
      <LeafPair y={78} scale={0.95} t={t} />
      <LeafPair y={64} scale={0.85} t={t} />

      {/* Secondary bud on right when fully grown */}
      {isFull && (
        <g>
          <path
            d="M 60 58 Q 71 53 76 45"
            stroke={t.stem}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 73 45 C 73 39, 76 34, 78 33 C 80 35, 81 40, 80 45 Z"
            fill={t.petalDeep}
          />
        </g>
      )}

      {/* Tropical hibiscus flower */}
      <HibiscusHead cx={60} cy={32} scale={isFull ? 1.06 : 0.94} t={t} />
    </g>
  );
}

function renderSunflower(stage: PlantStage, t: ToneSet) {
  if (stage === "sprout") {
    return (
      <g>
        <path
          d="M 60 104 V 82"
          stroke={t.stem}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <LeafPair y={86} scale={0.85} t={t} />
      </g>
    );
  }
  if (stage === "seedling") {
    return (
      <g>
        <path
          d="M 60 104 V 65"
          stroke={t.stem}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <LeafPair y={90} scale={0.95} t={t} />
        <LeafPair y={76} scale={0.82} t={t} />
      </g>
    );
  }
  if (stage === "bud") {
    return (
      <g>
        <path
          d="M 60 104 V 48"
          stroke={t.stem}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <LeafPair y={92} scale={1} t={t} />
        <LeafPair y={78} scale={0.9} t={t} />
        <LeafPair y={64} scale={0.78} t={t} />
        {/* Calyx & peeking bud */}
        <path d="M 54 45 Q 60 32 66 45 Z" fill={t.petal} />
        <path
          d="M 53 45 C 53 52, 67 52, 67 45 C 63 42, 57 42, 53 45 Z"
          fill={t.leaf}
        />
      </g>
    );
  }

  const isFull = stage === "fully_grown";
  return (
    <g>
      <path
        d="M 60 104 V 39"
        stroke={t.stem}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <LeafPair y={92} scale={1.02} t={t} />
      <LeafPair y={78} scale={0.94} t={t} />
      <LeafPair y={64} scale={0.84} t={t} />

      {/* Secondary side bloom when fully grown */}
      {isFull && (
        <g>
          <path
            d="M 60 58 Q 49 54 44 46"
            stroke={t.stem}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <SunflowerHead cx={42} cy={44} scale={0.56} t={t} />
        </g>
      )}

      {/* Primary bloom */}
      <SunflowerHead cx={60} cy={32} scale={isFull ? 1.05 : 0.94} t={t} />
    </g>
  );
}

function renderLavender(stage: PlantStage, t: ToneSet) {
  if (stage === "sprout") {
    return (
      <g>
        <path
          d="M 60 104 V 82"
          stroke={t.stem}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <LeafPair y={88} scale={0.75} t={t} />
      </g>
    );
  }
  if (stage === "seedling") {
    return (
      <g>
        <path
          d="M 60 104 V 66"
          stroke={t.stem}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <LeafPair y={92} scale={0.85} t={t} />
        <LeafPair y={80} scale={0.78} t={t} />
        <LeafPair y={70} scale={0.65} t={t} />
      </g>
    );
  }

  const isFull = stage === "fully_grown";
  const isBloomOrFull = stage === "bloom" || isFull;

  return (
    <g>
      <path
        d="M 60 104 V 38"
        stroke={t.stem}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <LeafPair y={94} scale={0.95} t={t} />
      <LeafPair y={83} scale={0.88} t={t} />
      <LeafPair y={72} scale={0.8} t={t} />
      <LeafPair y={61} scale={0.7} t={t} />

      {/* Side spikes on bloom/fully grown */}
      {isBloomOrFull && (
        <>
          <path
            d="M 60 54 L 49 41"
            stroke={t.stem}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <ellipse
            cx="48"
            cy="39"
            rx="3.4"
            ry="5.5"
            fill={t.petalDeep}
            transform="rotate(-18 48 39)"
          />
          <ellipse
            cx="51"
            cy="45"
            rx="3.2"
            ry="5"
            fill={t.petal}
            transform="rotate(-18 51 45)"
          />
        </>
      )}
      {isFull && (
        <>
          <path
            d="M 60 54 L 71 41"
            stroke={t.stem}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <ellipse
            cx="72"
            cy="39"
            rx="3.4"
            ry="5.5"
            fill={t.petalDeep}
            transform="rotate(18 72 39)"
          />
          <ellipse
            cx="69"
            cy="45"
            rx="3.2"
            ry="5"
            fill={t.petal}
            transform="rotate(18 69 45)"
          />
        </>
      )}

      {/* Main central lavender spire */}
      <ellipse cx="60" cy="44" rx="4.2" ry="6" fill={t.petalDeep} />
      <ellipse cx="58" cy="37" rx="3.5" ry="5" fill={t.petal} />
      <ellipse cx="62" cy="37" rx="3.5" ry="5" fill={t.petalDeep} />
      {isBloomOrFull && (
        <>
          <ellipse cx="60" cy="30" rx="3.8" ry="5.5" fill={t.petal} />
          <ellipse cx="60" cy="23" rx="3.1" ry="4.8" fill={t.center} />
        </>
      )}
    </g>
  );
}

function renderTulip(stage: PlantStage, t: ToneSet) {
  if (stage === "sprout") {
    return (
      <g>
        <path
          d="M 60 104 V 82"
          stroke={t.stem}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <LeafPair y={88} scale={0.85} t={t} />
      </g>
    );
  }
  if (stage === "seedling") {
    return (
      <g>
        <path
          d="M 60 104 V 72"
          stroke={t.stem}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M 60 104 C 46 92, 46 74, 52 66 C 58 76, 59 90, 60 104 Z"
          fill={t.leaf}
        />
        <path
          d="M 60 104 C 74 92, 74 74, 68 66 C 62 76, 61 90, 60 104 Z"
          fill={t.leafLight}
        />
      </g>
    );
  }

  const isFull = stage === "fully_grown";
  const isBud = stage === "bud";

  return (
    <g>
      <path
        d="M 60 104 V 44"
        stroke={t.stem}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Broad basal tulip leaves */}
      <path
        d="M 60 104 C 44 92, 44 74, 51 67 C 57 76, 59 90, 60 104 Z"
        fill={t.leaf}
      />
      <path
        d="M 60 104 C 76 92, 76 74, 69 67 C 63 76, 61 90, 60 104 Z"
        fill={t.leafLight}
      />
      <LeafPair y={64} scale={0.72} t={t} />

      {/* Secondary side bud at fully_grown */}
      {isFull && (
        <g>
          <path
            d="M 60 60 Q 48 56 43 46"
            stroke={t.stem}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 38 45 C 37 38, 41 34, 44 37 C 47 34, 49 39, 47 45 C 45 48, 40 48, 38 45 Z"
            fill={t.petal}
          />
        </g>
      )}

      {/* Main tulip cup */}
      {isBud ? (
        <path
          d="M 54 44 C 54 34, 57 27, 60 24 C 63 27, 66 34, 66 44 C 66 48, 54 48, 54 44 Z"
          fill={t.petal}
        />
      ) : (
        <g>
          <path
            d="M 49 38 C 48 27, 54 20, 60 24 C 66 20, 72 27, 71 38 C 70 46, 65 49, 60 49 C 55 49, 50 46, 49 38 Z"
            fill={t.petal}
          />
          <path
            d="M 55 48 C 54 36, 57 25, 60 22 C 63 25, 66 36, 65 48 Z"
            fill={t.petalDeep}
            opacity="0.5"
          />
          <path
            d="M 58 25 C 57 32, 57 39, 58 45"
            stroke={t.center}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.55"
          />
        </g>
      )}
    </g>
  );
}

export function Plant({
  plantType,
  stage,
  state,
  size = "md",
  showMound = true,
  className = "",
}: PlantProps) {
  const normalizedType = normalizePlantType(plantType);
  const seedName = getSeedById(normalizedType)?.name ?? normalizedType;
  const t = getTones(normalizedType, state);

  const isDead = state === "dead";
  const isDying = state === "dying";
  const isThirsty = state === "thirsty";

  const droopTransform = isDying
    ? "rotate(14 60 104)"
    : isThirsty
      ? "rotate(7 60 104)"
      : undefined;

  const label = `${seedName} (${STAGE_LABELS[stage]}, ${STATE_LABELS[state]})`;

  function renderBody() {
    if (isDead) return renderDead(t);
    if (stage === "seed") return renderSeed(normalizedType, t);

    switch (normalizedType) {
      case "cactus":
        return renderCactus(stage, t);
      case "rose":
        return renderRose(stage, t);
      case "sakura":
        return renderSakura(stage, state, t);
      case "lotus":
        return renderLotus(stage, t);
      case "hibiscus":
        return renderHibiscus(stage, t);
      case "lavender":
        return renderLavender(stage, t);
      case "tulip":
        return renderTulip(stage, t);
      case "sunflower":
      default:
        return renderSunflower(stage, t);
    }
  }

  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label={label}
      className={`${SIZE_CLASSES[size]} shrink-0 select-none ${className}`}
    >
      {/* Soil mound base */}
      {showMound && (
        <g>
          <ellipse cx="60" cy="106" rx="28" ry="6" fill={t.moundOuter} />
          <ellipse cx="60" cy="105" rx="19" ry="3.5" fill={t.moundInner} />
        </g>
      )}

      {/* Living / drooping / dead plant */}
      <g transform={droopTransform}>{renderBody()}</g>

      {/* Subtle thirsty / dying droplet cue */}
      {(isThirsty || isDying) && (
        <path
          d="M 96 22 Q 102 31 96 36 Q 90 31 96 22 Z"
          fill={isDying ? "#f87171" : "#60a5fa"}
          opacity="0.9"
        />
      )}
    </svg>
  );
}