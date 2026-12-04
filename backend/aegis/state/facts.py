"""Traced values: every fact carries a status and the ledger ids it rests on."""

from __future__ import annotations

from typing import Literal, Self

from pydantic import BaseModel, ConfigDict, model_validator

FactStatus = Literal["confirmed", "reported", "conflicting", "unknown"]


class Candidate[T](BaseModel):
    model_config = ConfigDict(frozen=True)

    value: T
    source: str


class Fact[T](BaseModel):
    model_config = ConfigDict(frozen=True)

    value: T | None = None
    status: FactStatus
    sources: list[str] = []
    candidates: list[Candidate[T]] = []
    planning_value: T | None = None
    rule: str | None = None
    ask_commander: bool = False
    reason: str | None = None

    @model_validator(mode="after")
    def _consistent(self) -> Self:
        if self.status in ("confirmed", "reported"):
            if self.value is None:
                raise ValueError(f"a {self.status} fact needs a value")
            if not self.sources:
                raise ValueError(f"a {self.status} fact needs at least one source")
        elif self.status == "conflicting":
            if len(self.candidates) < 2:
                raise ValueError("a conflicting fact needs at least two candidates")
            if self.planning_value is None or not self.rule:
                raise ValueError("a conflicting fact needs a planning value and a rule")
        elif self.value is not None or not self.reason:
            raise ValueError("an unknown fact has no value and needs a reason")
        return self

    @property
    def effective(self) -> T | None:
        """The value to plan with: the planning value while a conflict is open."""
        return self.planning_value if self.status == "conflicting" else self.value

    @classmethod
    def confirmed(cls, value: T, sources: list[str]) -> Fact[T]:
        return cls(value=value, status="confirmed", sources=sources)

    @classmethod
    def reported(cls, value: T, sources: list[str]) -> Fact[T]:
        return cls(value=value, status="reported", sources=sources)

    @classmethod
    def unknown(cls, reason: str) -> Fact[T]:
        return cls(status="unknown", reason=reason)

    @classmethod
    def conflicting(cls, candidates: list[Candidate[T]], planning_value: T, rule: str) -> Fact[T]:
        return cls(
            status="conflicting",
            candidates=candidates,
            sources=list(dict.fromkeys(c.source for c in candidates)),
            planning_value=planning_value,
            rule=rule,
            ask_commander=True,
        )
