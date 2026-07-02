import React from "react";
import { C } from "../styles/constants";

export default function AmbientBackdrop() {
  return (
    <svg className="absolute inset-0 w-full h-full opacity-[0.07]" preserveAspectRatio="none" viewBox="0 0 800 400">
      <path
        d="M0,200 Q50,120 100,200 T200,200 T300,200 T400,200 T500,200 T600,200 T700,200 T800,200"
        stroke={C.green}
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M0,260 Q50,340 100,260 T200,260 T300,260 T400,260 T500,260 T600,260 T700,260 T800,260"
        stroke={C.teal}
        strokeWidth="2"
        fill="none"
      />
    </svg>
  );
}