import { useEffect, useRef } from "react";

/**
 * Executa `callback` a cada `intervalMs`, sem re-render "loading" — feito pra
 * revalidar dados em background (status de device, alertas, histórico) sem que
 * o usuário precise clicar em nenhum botão de refresh.
 *
 * - Pausa quando a aba não está visível (evita poll inútil e gasto de bateria/rede)
 * - Executa um "tick" extra assim que a aba volta a ficar visível
 * - Sempre limpa o timer ao desmontar
 *
 * Uso:
 *   useAutoRefresh(() => fetchDevices({ silent: true }), 4000);
 */
export default function useAutoRefresh(callback, intervalMs, deps = []) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!intervalMs) return undefined;

    const tick = () => {
      if (document.visibilityState === "visible") {
        savedCallback.current();
      }
    };

    const id = setInterval(tick, intervalMs);

    const onVisibility = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs, ...deps]);
}