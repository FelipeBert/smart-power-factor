import React from "react";
import { Zap } from "lucide-react";
import { C, FONT_DISPLAY } from "../styles/constants";

export default function BrandMark() {
  return (
    <div className="flex items-center gap-2">
      <Zap size={26} color={C.green} strokeWidth={2.4} />
      <span style={{ fontFamily: FONT_DISPLAY, color: C.text }} className="text-2xl font-bold tracking-tight">
        Eco<span style={{ color: C.green }}>Phase</span>
      </span>
    </div>
  );
}