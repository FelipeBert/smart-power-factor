from datetime import datetime, timezone

from sqlalchemy import Float, Integer, String, DateTime, Boolean, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def agora_utc() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class Leitura(Base):
    __tablename__ = "leituras"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    device_id: Mapped[str] = mapped_column(String(50), index=True)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=agora_utc, index=True
    )

    tensao_v: Mapped[float] = mapped_column(Float)
    corrente_a: Mapped[float] = mapped_column(Float)
    potencia_ativa_kw: Mapped[float] = mapped_column(Float)
    potencia_reativa_kvar: Mapped[float] = mapped_column(Float)
    frequencia_hz: Mapped[float] = mapped_column(Float)
    temperatura_c: Mapped[float | None] = mapped_column(Float, nullable=True)

    fator_potencia: Mapped[float] = mapped_column(Float)
    potencia_aparente_kva: Mapped[float] = mapped_column(Float)
    thd_pct: Mapped[float | None] = mapped_column(Float, nullable=True)

    qualidade_fp: Mapped[str] = mapped_column(String(10))
    qualidade_tensao: Mapped[str] = mapped_column(String(10))
    qualidade_frequencia: Mapped[str] = mapped_column(String(10))

    notificado_sns: Mapped[bool] = mapped_column(Boolean, default=False, index=True)


class Alerta(Base):
    __tablename__ = "alertas"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    device_id: Mapped[str] = mapped_column(String(50), index=True)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=agora_utc, index=True
    )

    tipo: Mapped[str] = mapped_column(String(30))
    severidade: Mapped[str] = mapped_column(String(10))
    mensagem: Mapped[str] = mapped_column(Text)
    valor_medido: Mapped[float] = mapped_column(Float)
    valor_limite: Mapped[float] = mapped_column(Float)
    resolvido: Mapped[bool] = mapped_column(Boolean, default=False)