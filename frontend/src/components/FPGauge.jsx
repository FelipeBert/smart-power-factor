import React from "react";
import { C, FONT_BODY, FONT_MONO, clamp } from "../styles/constants";

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

function angleForValue(v) {
  return 180 - clamp(v, 0, 1) * 180;
}

function describeArc(cx, cy, r, v0, v1) {
  const a0 = angleForValue(v0);
  const a1 = angleForValue(v1);
  const p0 = polarToCartesian(cx, cy, r, a0);
  const p1 = polarToCartesian(cx, cy, r, a1);
  const largeArc = Math.abs(a0 - a1) > 180 ? 1 : 0;
  return `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${largeArc} 1 ${p1.x} ${p1.y}`;
}

export default function FPGauge({ value, target }) {
  const cx = 110;
  const cy = 108;
  const r = 84;
  const needleTip = polarToCartesian(cx, cy, r - 12, angleForValue(value));
  const targetTick = polarToCartesian(cx, cy, r + 10, angleForValue(target));
  const targetTickInner = polarToCartesian(cx, cy, r - 16, angleForValue(target));

  const status = value >= target ? "ok" : value >= target - 0.1 ? "warn" : "crit";
  const statusColor = status === "ok" ? C.green : status === "warn" ? C.amber : C.red;

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 220 130" className="w-full max-w-[300px]">
        {/* track */}
        <path d={describeArc(cx, cy, r, 0, 1)} stroke={C.border} strokeWidth="14" fill="none" strokeLinecap="round" />
        {/* zones */}
        <path d={describeArc(cx, cy, r, 0, 0.7)} stroke={C.red} strokeOpacity="0.55" strokeWidth="14" fill="none" strokeLinecap="round" />
        <path d={describeArc(cx, cy, r, 0.7, 0.92)} stroke={C.amber} strokeOpacity="0.55" strokeWidth="14" fill="none" />
        <path d={describeArc(cx, cy, r, 0.92, 1)} stroke={C.green} strokeOpacity="0.7" strokeWidth="14" fill="none" strokeLinecap="round" />

        {/* target tick */}
        <line x1={targetTickInner.x} y1={targetTickInner.y} x2={targetTick.x} y2={targetTick.y} stroke={C.text} strokeWidth="2.5" />
        <text x={targetTick.x} y={targetTick.y - (angleForValue(target) > 90 ? 8 : -6)} fill={C.textMuted} fontSize="9" fontFamily={FONT_MONO} textAnchor="middle">
          meta {target.toFixed(2)}
        </text>

        {/* needle */}
        <line x1={cx} y1={cy} x2={needleTip.x} y2={needleTip.y} stroke={statusColor} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="7" fill={statusColor} />
        <circle cx={cx} cy={cy} r="3" fill={C.bg} />

        {/* scale labels */}
        <text x={polarToCartesian(cx, cy, r + 20, 180).x} y={polarToCartesian(cx, cy, r + 20, 180).y} fill={C.textFaint} fontSize="9" fontFamily={FONT_MONO} textAnchor="middle">0.0</text>
        <text x={polarToCartesian(cx, cy, r + 20, 90).x} y={polarToCartesian(cx, cy, r + 20, 90).y - 2} fill={C.textFaint} fontSize="9" fontFamily={FONT_MONO} textAnchor="middle">0.5</text>
        <text x={polarToCartesian(cx, cy, r + 20, 0).x} y={polarToCartesian(cx, cy, r + 20, 0).y} fill={C.textFaint} fontSize="9" fontFamily={FONT_MONO} textAnchor="middle">1.0</text>
      </svg>
      <div className="-mt-3 text-center">
        <div style={{ fontFamily: FONT_MONO, color: statusColor }} className="text-4xl font-bold tabular-nums">
          {value.toFixed(2)}
        </div>
        <div style={{ fontFamily: FONT_BODY, color: C.textMuted }} className="text-xs tracking-wide uppercase mt-1">
          Fator de Potência — tempo real
        </div>
      </div>
    </div>
  );
}