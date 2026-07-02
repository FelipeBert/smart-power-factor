import React from "react";
import { C, FONT_MONO } from "../styles/constants";

export function SeriesToggle({ label, color, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs"
      style={{
        fontFamily: FONT_MONO,
        color: active ? C.text : C.textFaint,
        backgroundColor: active ? C.surface2 : "transparent",
        border: `1px solid ${active ? color : C.border}`,
      }}
    >
      <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: active ? color : C.textFaint }} />
      {label}
    </button>
  );
}

export function FilterChip({ label, active, onClick, color }) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-1.5 rounded-lg text-xs"
      style={{
        fontFamily: FONT_MONO,
        color: active ? color : C.textMuted,
        backgroundColor: active ? C.surface2 : "transparent",
        border: `1px solid ${active ? color : C.border}`,
      }}
    >
      {label}
    </button>
  );
}

export default SeriesToggle;