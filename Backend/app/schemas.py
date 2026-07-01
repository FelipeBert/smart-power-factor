from datetime import datetime
from pydantic import BaseModel, Field, model_validator


class PayloadESP32(BaseModel):
    """
    Formato exato do JSON que o ESP32 publica no tópico MQTT.
    Exemplo de payload:
    {
        "device_id": "esp32-planta-01",
        "tensao_v": 231.4,
        "corrente_a": 8.62,
        "potencia_ativa_kw": 1.97,
        "potencia_reativa_kvar": 0.41,
        "frequencia_hz": 60.02,
        "temperatura_c": 38.5
    }
    """
    device_id: str = Field(..., min_length=1, max_length=50)
    tensao_v: float = Field(..., gt=0, lt=500)
    corrente_a: float = Field(..., ge=0, lt=1000)
    potencia_ativa_kw: float = Field(..., ge=0)
    potencia_reativa_kvar: float = Field(..., ge=0)
    frequencia_hz: float = Field(..., gt=40, lt=70)
    temperatura_c: float | None = Field(default=None, ge=-20, lt=120)
    thd_pct: float | None = Field(default=None, ge=0, lt=100)
    notificado_sns: bool | None = Field(default=False)

    @model_validator(mode="after")
    def valida_consistencia(self):
        """Rejeita payloads fisicamente impossíveis."""
        p_aparente = (self.potencia_ativa_kw**2 + self.potencia_reativa_kvar**2) ** 0.5
        if p_aparente > 0:
            fp_calculado = self.potencia_ativa_kw / p_aparente
            if fp_calculado > 1.001:
                raise ValueError(f"FP calculado {fp_calculado:.3f} > 1.0 — payload inválido")
        return self


class LeituraOut(BaseModel):
    id: int
    device_id: str
    timestamp: datetime
    tensao_v: float
    corrente_a: float
    potencia_ativa_kw: float
    potencia_reativa_kvar: float
    frequencia_hz: float
    temperatura_c: float | None
    fator_potencia: float
    potencia_aparente_kva: float
    thd_pct: float | None
    qualidade_fp: str
    qualidade_tensao: str
    qualidade_frequencia: str

    model_config = {"from_attributes": True}


class AlertaOut(BaseModel):
    id: int
    device_id: str
    timestamp: datetime
    tipo: str
    severidade: str
    mensagem: str
    valor_medido: float
    valor_limite: float
    resolvido: bool

    model_config = {"from_attributes": True}


class ResumoDevice(BaseModel):
    device_id: str
    ultima_leitura: datetime
    fator_potencia: float
    tensao_v: float
    corrente_a: float
    frequencia_hz: float
    potencia_ativa_kw: float
    potencia_reativa_kvar: float
    qualidade_fp: str
    alertas_ativos: int
