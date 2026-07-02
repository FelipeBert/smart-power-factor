import React from "react";
import { C, FONT_BODY, FONT_MONO } from "../styles/constants";

export default function MetricCard({ icon: Icon, label, value, unit, accent, sub }) {
  return (
    <div
      className="rounded-xl p-4 flex flex-col justify-between h-full"
      style={{ backgroundColor: C.surfaceSolid, border: `1px solid ${C.border}` }}
    >
      <div className="flex items-center justify-between mb-3">
        <span style={{ fontFamily: FONT_BODY, color: C.textMuted }} className="text-[11px] uppercase tracking-wider">
          {label}
        </span>
        <Icon size={16} color={accent} strokeWidth={2} />
      </div>
      <div className="flex items-baseline gap-1">
        <span style={{ fontFamily: FONT_MONO, color: C.text }} className="text-2xl sm:text-3xl font-semibold tabular-nums">
          {value}
        </span>
        <span style={{ fontFamily: FONT_MONO, color: C.textMuted }} className="text-sm">
          {unit}
        </span>
      </div>
      {sub && (
        <div style={{ fontFamily: FONT_BODY, color: C.textFaint }} className="text-[11px] mt-2">
          {sub}
        </div>
      )}
    </div>
  );
}