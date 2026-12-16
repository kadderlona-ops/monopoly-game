import React, { useEffect, useRef, useState } from 'react';

interface Dice3DProps {
  values: [number, number] | null;
  rolling: boolean;
  reducedMotion?: boolean;
}

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Target CSS 3D cube rotations so the rolled value faces the viewer (+Z).
// Opposite faces sum to 7: 1<->6, 2<->5, 3<->4.
const FACE_ORIENTATIONS: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(-90deg) rotateY(0deg)',
  3: 'rotateX(0deg) rotateY(-90deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(90deg) rotateY(0deg)',
  6: 'rotateX(180deg) rotateY(0deg)',
};

const FACE_DEFINITIONS: Array<{ value: number; transform: string }> = [
  { value: 1, transform: 'rotateY(0deg) translateZ(var(--die-half))' },
  { value: 2, transform: 'rotateX(90deg) translateZ(var(--die-half))' },
  { value: 3, transform: 'rotateY(90deg) translateZ(var(--die-half))' },
  { value: 4, transform: 'rotateY(-90deg) translateZ(var(--die-half))' },
  { value: 5, transform: 'rotateX(-90deg) translateZ(var(--die-half))' },
  { value: 6, transform: 'rotateX(180deg) translateZ(var(--die-half))' },
];

const PipFace: React.FC<{ value: number; className?: string; style?: React.CSSProperties }> = ({
  value,
  className = '',
  style,
}) => {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  return (
    <div style={style} className={`dice-face dice-face-ivory grid grid-cols-3 grid-rows-3 ${className}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="flex items-center justify-center">
          {pips.includes(i) && (
            <span className={`dice-pip ${value === 1 ? 'dice-pip--one' : ''}`} />
          )}
        </div>
      ))}
    </div>
  );
};

const SingleDie: React.FC<{
  value: number;
  rolling: boolean;
  settling: boolean;
  reducedMotion: boolean;
  tilt: string;
  variant: 'a' | 'b';
}> = ({ value, rolling, settling, reducedMotion, tilt, variant }) => {
  const restingTransform = `${tilt} ${FACE_ORIENTATIONS[value] ?? FACE_ORIENTATIONS[1]}`;
  const isRolling = rolling && !reducedMotion;
  const isSettling = settling && !isRolling && !reducedMotion;

  return (
    <div className="relative flex flex-col items-center">
      <div
        className={`dice-hop ${
          isRolling
            ? variant === 'a'
              ? 'dice-hop--rolling-a'
              : 'dice-hop--rolling-b'
            : isSettling
            ? variant === 'a'
              ? 'dice-hop--settle-a'
              : 'dice-hop--settle-b'
            : ''
        }`}
      >
        <div className="dice-scene">
          <div
            className={`dice-cube ${
              isRolling
                ? variant === 'a'
                  ? 'dice-cube--rolling-a'
                  : 'dice-cube--rolling-b'
                : ''
            }`}
            style={{
              transform: isRolling ? undefined : restingTransform,
              transition: reducedMotion ? 'none' : undefined,
            }}
          >
            {FACE_DEFINITIONS.map((face) => (
              <PipFace
                key={face.value}
                value={face.value}
                style={{ transform: face.transform }}
              />
            ))}
          </div>
        </div>
      </div>
      {/* Soft cast shadow that lifts & shrinks while die is airborne */}
      <div
        aria-hidden="true"
        className={`dice-shadow ${
          isRolling ? 'dice-shadow--airborne' : isSettling ? 'dice-shadow--settle' : ''
        }`}
      />
    </div>
  );
};

export const Dice3D: React.FC<Dice3DProps> = ({ values, rolling, reducedMotion = false }) => {
  const d1 = values?.[0] ?? 1;
  const d2 = values?.[1] ?? 6;
  const isDoubles = values !== null && d1 === d2;

  const [settling, setSettling] = useState(false);
  const prevRollingRef = useRef(rolling);
  const prevValuesKeyRef = useRef(values ? `${values[0]}-${values[1]}` : '');

  useEffect(() => {
    const valKey = values ? `${values[0]}-${values[1]}` : '';
    const rollJustFinished = prevRollingRef.current && !rolling;
    const valuesChanged = valKey !== '' && valKey !== prevValuesKeyRef.current;

    prevRollingRef.current = rolling;
    prevValuesKeyRef.current = valKey;

    if ((rollJustFinished || (!rolling && valuesChanged)) && !reducedMotion) {
      setSettling(true);
      const timer = window.setTimeout(() => setSettling(false), 520);
      return () => window.clearTimeout(timer);
    }
  }, [rolling, values, reducedMotion]);

  return (
    <div className="flex flex-col items-center gap-1 sm:gap-1.5" data-testid="dice-3d">
      <div className="flex items-center gap-2.5 sm:gap-3.5 md:gap-4 py-0.5">
        <SingleDie
          value={d1}
          rolling={rolling}
          settling={settling}
          reducedMotion={reducedMotion}
          tilt="rotateX(-22deg) rotateY(24deg) rotateZ(-4deg)"
          variant="a"
        />
        <SingleDie
          value={d2}
          rolling={rolling}
          settling={settling}
          reducedMotion={reducedMotion}
          tilt="rotateX(-19deg) rotateY(-25deg) rotateZ(5deg)"
          variant="b"
        />
      </div>
      {values && (
        <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono font-bold text-slate-700 dark:text-slate-100 tabular-nums px-2 sm:px-2.5 py-0.5 rounded-lg bg-white/85 dark:bg-[#101B36]/90 border border-slate-200 dark:border-slate-700/80 shadow-sm">
          <span>
            {d1} + {d2} = {d1 + d2}
          </span>
          {isDoubles && (
            <span className="text-[#F5C451] font-extrabold tracking-wide">★ 2×</span>
          )}
        </div>
      )}
    </div>
  );
};
