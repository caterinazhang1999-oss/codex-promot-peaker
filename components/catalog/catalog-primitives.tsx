type VisualVariant =
  | "ring"
  | "straps"
  | "whisk"
  | "loops"
  | "pellets"
  | "machine"
  | "cart"
  | "house"
  | "cable";

const visualMap = {
  proj_editorial: {
    variant: "ring" as VisualVariant,
    colors: ["#d7a4ae", "#ddd6cd", "#1f2933", "#7a8b8c"]
  },
  proj_dashboard: {
    variant: "cart" as VisualVariant,
    colors: ["#1f4aa8", "#d8d1c7", "#8f9a96", "#0f1720"]
  },
  proj_campaign: {
    variant: "house" as VisualVariant,
    colors: ["#ece7dd", "#1e2934", "#8ea0ad", "#d4c6b8"]
  },
  asset_1: {
    variant: "ring" as VisualVariant,
    colors: ["#d9a5ae", "#f2eee7", "#2d3640", "#7f8d93"]
  },
  asset_2: {
    variant: "cart" as VisualVariant,
    colors: ["#1f4ba7", "#e9e3d8", "#8b9794", "#1a2028"]
  },
  asset_3: {
    variant: "straps" as VisualVariant,
    colors: ["#9a9d86", "#e7ddd0", "#a6b7c0", "#dbaeb6"]
  }
} as const;

export function getVisualForId(id: string) {
  return visualMap[id as keyof typeof visualMap] ?? {
    variant: "cable" as VisualVariant,
    colors: ["#d8d1c7", "#161616", "#8ea0ad", "#d7a4ae"]
  };
}

export function ColorDots({
  colors,
  className
}: {
  colors: readonly string[];
  className?: string;
}) {
  return (
    <div className={`mt-3 flex gap-1.5 ${className ?? ""}`}>
      {colors.map((color) => (
        <span
          key={color}
          className="h-[6px] w-[6px] rounded-full border border-black/10"
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}

export function CatalogFigure({
  variant,
  className
}: {
  variant: VisualVariant;
  className?: string;
}) {
  return (
    <div className={`relative h-[220px] w-full ${className ?? ""}`}>
      {variant === "ring" ? <RingFigure /> : null}
      {variant === "straps" ? <StrapsFigure /> : null}
      {variant === "whisk" ? <WhiskFigure /> : null}
      {variant === "loops" ? <LoopsFigure /> : null}
      {variant === "pellets" ? <PelletsFigure /> : null}
      {variant === "machine" ? <MachineFigure /> : null}
      {variant === "cart" ? <CartFigure /> : null}
      {variant === "house" ? <HouseFigure /> : null}
      {variant === "cable" ? <CableFigure /> : null}
    </div>
  );
}

function RingFigure() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative h-24 w-24 rounded-full bg-[#dba9b1] shadow-[0_14px_24px_rgba(83,62,63,0.14)]">
        <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f1ece4]" />
      </div>
    </div>
  );
}

function StrapsFigure() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative h-28 w-40">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="absolute left-1/2 h-[10px] w-28 -translate-x-1/2 rounded-full bg-[#8f9279] shadow-[0_8px_14px_rgba(73,76,58,0.1)]"
            style={{
              top: `${35 + index * 22}px`,
              transform: `translateX(-50%) rotate(${index % 2 === 0 ? -18 : -12}deg)`
            }}
          >
            <span className="absolute left-1 top-1/2 h-[4px] w-[4px] -translate-y-1/2 rounded-full border border-[#7b7e67]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function WhiskFigure() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative h-28 w-24">
        <div className="absolute left-1/2 top-4 h-10 w-[2px] -translate-x-1/2 bg-[#cfd7d8]" />
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className="absolute left-1/2 top-6 h-16 w-8 -translate-x-1/2 rounded-full border border-[#d8dfdf]"
            style={{
              transform: `translateX(-50%) rotate(${index * 20 - 30}deg)`
            }}
          />
        ))}
        <div className="absolute bottom-4 left-1/2 h-6 w-5 -translate-x-1/2 rounded-b-full bg-[#c8d4d5]" />
      </div>
    </div>
  );
}

function LoopsFigure() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative h-40 w-44">
        {[0, 1, 2, 3, 4].map((index) => (
          <span
            key={index}
            className="absolute left-1/2 top-1/2 rounded-full border border-[#c9c1b6]"
            style={{
              width: `${76 + index * 10}px`,
              height: `${38 + index * 16}px`,
              transform: `translate(-50%, -50%) rotate(${index * 18 - 22}deg)`
            }}
          />
        ))}
      </div>
    </div>
  );
}

function PelletsFigure() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <span
            key={index}
            className="h-9 w-9 rounded-full bg-[#dfb5bb] shadow-[0_8px_14px_rgba(86,60,62,0.09)]"
          />
        ))}
      </div>
    </div>
  );
}

function MachineFigure() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative h-32 w-24 rounded-[16px] border border-[#dfd8cf] bg-[#f5f0e8] shadow-[0_14px_24px_rgba(115,108,97,0.08)]">
        <div className="absolute left-1/2 top-5 h-10 w-10 -translate-x-1/2 rounded-full border border-[#d6d0c7]" />
        <div className="absolute left-1/2 top-10 h-[1px] w-10 -translate-x-1/2 bg-[#c9c1b6]" />
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">
          {Array.from({ length: 3 }).map((_, index) => (
            <span key={index} className="h-3 w-3 rounded-full bg-[#b49f8f]" />
          ))}
        </div>
      </div>
    </div>
  );
}

function CartFigure() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative h-28 w-36">
        <div className="absolute left-1/2 top-4 h-4 w-20 -translate-x-1/2 rounded-full border-2 border-[#1c49a5]" />
        <div className="absolute left-1/2 top-8 h-16 w-28 -translate-x-1/2 rounded-[12px] bg-[#1f4aa8] shadow-[0_14px_24px_rgba(33,62,124,0.16)]" />
        <div className="absolute bottom-0 left-8 h-5 w-5 rounded-full bg-[#1f4aa8]" />
        <div className="absolute bottom-0 right-8 h-5 w-5 rounded-full bg-[#1f4aa8]" />
      </div>
    </div>
  );
}

function HouseFigure() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative h-28 w-32 rounded-[8px] border border-[#cfc7bd] bg-[#f6f2eb] shadow-[0_14px_24px_rgba(115,108,97,0.06)]">
        <div className="absolute inset-x-3 top-4 h-[1px] rotate-[20deg] bg-[#918a81]" />
        <div className="absolute inset-x-4 bottom-6 h-[1px] bg-[#c9c1b7]" />
      </div>
    </div>
  );
}

function CableFigure() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative h-40 w-44">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className="absolute left-1/2 top-1/2 rounded-full border border-[#d7d8db]"
            style={{
              width: `${74 + index * 8}px`,
              height: `${90 + index * 6}px`,
              transform: `translate(-50%, -50%) rotate(${index * 14 - 26}deg)`
            }}
          />
        ))}
        <div className="absolute left-1/2 top-1/2 h-7 w-3 -translate-x-1/2 translate-y-10 rounded-full bg-[#1f4aa8]" />
      </div>
    </div>
  );
}
