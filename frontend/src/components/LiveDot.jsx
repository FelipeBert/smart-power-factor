import React from "react";
import { C } from "../styles/constants";

export default function LiveDot({ pulsing = true }) {
  return (
    <span className="relative inline-flex h-2 w-2">
      {pulsing && (
        <span
          className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60"
          style={{ backgroundColor: C.green }}
        />
      )}
      <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: C.green }} />
    </span>
  );
}