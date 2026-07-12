import React, { useState, useMemo } from "react";
import { X, ChevronLeft, ChevronRight, FileText, CheckCircle2, Loader2, Download } from "lucide-react";
import { C, FONT_DISPLAY, FONT_BODY, FONT_MONO } from "../styles/constants";

const REPORT_FILE_URL = "/relatorios/relatorio-ecophase-mock.pdf";
const REPORT_FILE_NAME = "relatorio-ecophase.pdf";

const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];
const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function sameDay(a, b) {
  return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function fmt(date) {
  if (!date) return "—";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function ReportModal({ open, onClose, deviceName }) {
  const today = useMemo(() => new Date(), []);
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | generating | done

  if (!open) return null;

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const handlePickDay = (day) => {
    if (!day || day > today) return;
    if (!start || (start && end)) {
      setStart(day);
      setEnd(null);
      return;
    }
    if (day < start) {
      setEnd(start);
      setStart(day);
    } else {
      setEnd(day);
    }
  };

  const inRange = (day) => {
    if (!day || !start || !end) return false;
    return day > start && day < end;
  };

  const handleClose = () => {
    setStatus("idle");
    setStart(null);
    setEnd(null);
    onClose();
  };

  const handleGerar = () => {
    if (!start || !end || status === "generating") return;
    setStatus("generating");
    setTimeout(() => {
      setStatus("done");
      const link = document.createElement("a");
      link.href = REPORT_FILE_URL;
      link.download = REPORT_FILE_NAME;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 1400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ backgroundColor: "rgba(4, 8, 12, 0.72)" }}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl p-5 sm:p-6"
        style={{ backgroundColor: C.surfaceSolid, border: `1px solid ${C.border}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-1">
          <div className="flex items-center gap-2">
            <FileText size={16} color={C.green} />
            <div style={{ fontFamily: FONT_DISPLAY, color: C.text }} className="text-sm font-semibold uppercase tracking-wide">
              Gerar Relatório
            </div>
          </div>
          <button onClick={handleClose} className="p-1 -mt-1 -mr-1" style={{ color: C.textFaint }}>
            <X size={16} />
          </button>
        </div>
        <p style={{ fontFamily: FONT_BODY, color: C.textFaint }} className="text-xs mb-4">
          {deviceName ? `Selecione o período para ${deviceName}` : "Selecione o período desejado"}
        </p>

        {status === "done" ? (
          <div className="flex flex-col items-center text-center gap-3 py-6">
            <div className="rounded-full p-3" style={{ backgroundColor: C.greenDim }}>
              <CheckCircle2 size={28} color={C.green} />
            </div>
            <div>
              <div style={{ fontFamily: FONT_BODY, color: C.text }} className="text-sm font-medium">
                Relatório gerado com sucesso
              </div>
              <p style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-[11px] mt-1">
                {fmt(start)} — {fmt(end)}
              </p>
            </div>
            <button
              onClick={handleGerar}
              className="flex items-center gap-1.5 text-xs rounded-lg px-3 py-1.5"
              style={{ fontFamily: FONT_MONO, color: C.green, backgroundColor: C.greenDim, border: `1px solid ${C.greenDeep}` }}
            >
              <Download size={12} /> Baixar novamente
            </button>
            <button
              onClick={handleClose}
              className="text-xs mt-1"
              style={{ fontFamily: FONT_BODY, color: C.textFaint }}
            >
              Fechar
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-2">
              <button
                onClick={() => setViewDate(new Date(year, month - 1, 1))}
                className="p-1 rounded-md"
                style={{ color: C.textFaint, backgroundColor: C.surface }}
              >
                <ChevronLeft size={14} />
              </button>
              <span style={{ fontFamily: FONT_MONO, color: C.text }} className="text-xs">
                {MONTHS[month]} {year}
              </span>
              <button
                onClick={() => setViewDate(new Date(year, month + 1, 1))}
                disabled={year === today.getFullYear() && month === today.getMonth()}
                className="p-1 rounded-md"
                style={{ color: C.textFaint, backgroundColor: C.surface, opacity: (year === today.getFullYear() && month === today.getMonth()) ? 0.35 : 1 }}
              >
                <ChevronRight size={14} />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-1">
              {WEEKDAYS.map((w, i) => (
                <div key={i} style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-center text-[10px] py-1">
                  {w}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 mb-4">
              {cells.map((day, i) => {
                if (!day) return <div key={i} />;
                const isStart = sameDay(day, start);
                const isEnd = sameDay(day, end);
                const isEdge = isStart || isEnd;
                const isInRange = inRange(day);
                const isFuture = day > today;
                return (
                  <button
                    key={i}
                    disabled={isFuture}
                    onClick={() => handlePickDay(day)}
                    className="aspect-square rounded-md text-[11px] flex items-center justify-center"
                    style={{
                      fontFamily: FONT_MONO,
                      backgroundColor: isEdge ? C.green : isInRange ? C.greenDim : "transparent",
                      color: isEdge ? "#062617" : isFuture ? C.textFaint : C.text,
                      opacity: isFuture ? 0.3 : 1,
                      cursor: isFuture ? "not-allowed" : "pointer",
                      fontWeight: isEdge ? 700 : 400,
                      transition: "background-color 150ms ease",
                    }}
                  >
                    {day.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between mb-4 rounded-lg px-3 py-2" style={{ backgroundColor: C.surface, border: `1px solid ${C.border}` }}>
              <div>
                <div style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-[10px] uppercase">De</div>
                <div style={{ fontFamily: FONT_MONO, color: C.text }} className="text-xs">{fmt(start)}</div>
              </div>
              <div style={{ color: C.textFaint }}>→</div>
              <div className="text-right">
                <div style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-[10px] uppercase">Até</div>
                <div style={{ fontFamily: FONT_MONO, color: C.text }} className="text-xs">{fmt(end)}</div>
              </div>
            </div>

            <button
              onClick={handleGerar}
              disabled={!start || !end || status === "generating"}
              className="w-full rounded-xl py-2.5 flex items-center justify-center gap-2 font-semibold"
              style={{
                fontFamily: FONT_DISPLAY,
                backgroundColor: start && end ? C.green : C.border,
                color: start && end ? "#062617" : C.textFaint,
                cursor: start && end && status !== "generating" ? "pointer" : "not-allowed",
              }}
            >
              {status === "generating" ? (
                <><Loader2 size={16} className="animate-spin" /> Compilando relatório...</>
              ) : (
                <><FileText size={16} /> Gerar Relatório</>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}