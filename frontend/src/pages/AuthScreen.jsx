import React, { useState } from "react";
import { Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import { C, FONT_DISPLAY, FONT_BODY, FONT_MONO } from "../styles/constants";
import AmbientBackdrop from "../components/AmbientBackdrop";
import BrandMark from "../components/BrandMark";

export default function AuthScreen({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    
    if (!email.trim() || !password.trim()) {
      setError("Informe o e-mail e a senha operacional.");
      return;
    }

    setError("");
    setLoading(true);

    // Simulação técnica de handshake/autenticação local antes de liberar a API
    setTimeout(() => {
      setLoading(false);
      onLogin(email);
    }, 750);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleSubmit();
    }
  };

  const inputStyle = {
    fontFamily: FONT_BODY,
    backgroundColor: C.surface,
    border: `1px solid ${C.border}`,
    color: C.text,
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center px-4 py-10 relative overflow-hidden"
      style={{ backgroundColor: C.bg }}
    >
      {/* Ondas decorativas de rede senoidal ao fundo */}
      <AmbientBackdrop />

      <div className="relative z-10 w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <BrandMark />
          <p style={{ fontFamily: FONT_BODY, color: C.textMuted }} className="text-sm mt-2 text-center">
            Correção de fator de potência &amp; monitoramento em tempo real
          </p>
        </div>

        <div
          className="rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
          style={{ backgroundColor: C.surfaceSolid, border: `1px solid ${C.border}` }}
        >
          <div>
            <div style={{ fontFamily: FONT_DISPLAY, color: C.text }} className="text-sm font-semibold uppercase tracking-wide mb-1">
              Terminal Operacional
            </div>
            <p style={{ fontFamily: FONT_BODY, color: C.textFaint }} className="text-xs">
              Autenticação do operador do painel EcoPhase
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span style={{ fontFamily: FONT_BODY, color: C.textMuted }} className="text-[11px] uppercase tracking-wide">
                E-mail de Engenharia
              </span>
              <div className="flex items-center gap-2 rounded-lg px-3 py-2.5" style={inputStyle}>
                <Mail size={15} color={C.textFaint} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="operador@empresa.com"
                  className="bg-transparent outline-none flex-1 text-sm"
                  style={{ fontFamily: FONT_MONO, color: C.text }}
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span style={{ fontFamily: FONT_BODY, color: C.textMuted }} className="text-[11px] uppercase tracking-wide">
                Chave de Acesso
              </span>
              <div className="flex items-center gap-2 rounded-lg px-3 py-2.5" style={inputStyle}>
                <Lock size={15} color={C.textFaint} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="••••••••"
                  className="bg-transparent outline-none flex-1 text-sm"
                  style={{ fontFamily: FONT_MONO, color: C.text }}
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="focus:outline-none">
                  {showPassword ? <EyeOff size={15} color={C.textFaint} /> : <Eye size={15} color={C.textFaint} />}
                </button>
              </div>
            </label>

            {error && (
              <div style={{ fontFamily: FONT_BODY, color: C.red }} className="text-xs -mt-1">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl py-3 flex items-center justify-center gap-2 font-semibold transition-opacity select-none"
              style={{
                fontFamily: FONT_DISPLAY,
                backgroundColor: C.green,
                color: "#062617",
                opacity: loading ? 0.85 : 1,
                cursor: loading ? "not-allowed" : "pointer",
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Estabelecendo Handshake…
                </>
              ) : (
                <>Conectar ao Terminal</>
              )}
            </button>
          </form>
        </div>

        <p style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-center text-[11px] mt-6">
          FastAPI · MQTT · SQLite · WebSocket
        </p>
      </div>
    </div>
  );
}