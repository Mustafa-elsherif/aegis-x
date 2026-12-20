"""Redacted review of a private draft. No prose, coordinates or media accepted."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Literal
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, model_validator

from aegis.api.incidents import RateLimiter
from aegis.ledger.ledger import Ledger

Fact = Literal["place", "event", "source", "injuries", "time", "crossing", "photoResult", "second"]
Product = Literal["brief", "directory", "photoResult", "path"]
DEPENDENCIES: dict[Product, tuple[Fact, ...]] = {
    "brief": ("place", "event", "source", "injuries", "time", "crossing", "second", "photoResult"),
    "directory": ("place", "second"),
    "path": ("place", "second", "crossing"),
    "photoResult": ("photoResult",),
}
# Review reminders, not physical validity or evidence of safety.
RECHECK = {"seen": 15, "heard": 10, "relayed": 5, "?": 5, "vision": 10}


class Claim(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    version: int = Field(ge=1, le=1000000)
    received: AwareDatetime
    source: Literal["seen", "heard", "relayed", "?", "vision"]
    observed: AwareDatetime | None = None
    known: bool


class Snapshot(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(ge=0, le=1000000)
    claims: dict[Fact, Claim]
    disputed: bool = False
    pin: bool = False

    @model_validator(mode="after")
    def consistent(self) -> Snapshot:
        if any(c.version > self.revision for c in self.claims.values()):
            raise ValueError("Future evidence revision")
        return self


class Comparison(BaseModel):
    model_config = ConfigDict(extra="forbid")
    current: Snapshot
    previous: Snapshot | None = None


class Basis(BaseModel):
    id: str
    field: Fact
    producer: str
    version: int
    age_seconds: int
    expires: AwareDatetime
    status: Literal["unknown", "expired", "review", "recorded"]
    source: str
    observed: AwareDatetime | None
    received: AwareDatetime


class Assessment(BaseModel):
    product: Product
    depends_on: list[str]
    changed: list[Fact]
    review: list[Fact]


class Review(BaseModel):
    revision: int
    issued: AwareDatetime
    evidence: list[Basis]
    outputs: list[Assessment]


def assess(data: Comparison, now: datetime) -> Review:
    current, previous = data.current, data.previous
    if previous and current.revision <= previous.revision:
        raise HTTPException(409, "Stale revision")
    ledger = Ledger(uuid4().hex)
    facts: dict[Fact, Basis] = {}
    old = previous.claims if previous else {}
    for field, c in current.claims.items():
        if field in old and c != old[field] and c.version <= old[field].version:
            raise HTTPException(409, "Evidence revision not advanced")
        if c.received > now + timedelta(minutes=2) or (
            c.observed and c.observed > c.received + timedelta(minutes=2)
        ):
            raise HTTPException(422, "Check clock")
        start = c.observed or c.received
        expiry = start + timedelta(minutes=RECHECK[c.source])
        producer = {"photoResult": "vision", "second": "witness-2"}.get(field, "witness-1")
        entry = ledger.append(
            "report",
            producer=producer,
            payload={"field": field, "revision": c.version, "source": c.source},
        )
        facts[field] = Basis(
            id=entry.id,
            field=field,
            producer=producer,
            version=c.version,
            age_seconds=max(0, int((now - start).total_seconds())),
            expires=expiry,
            source=c.source,
            observed=c.observed,
            received=c.received,
            status="unknown"
            if not c.known
            else "expired"
            if expiry <= now
            else "review"
            if (current.disputed and field in ("place", "second")) or c.source in ("relayed", "?")
            else "recorded",
        )
    outputs = []
    for product, fields in DEPENDENCIES.items():
        changed = [f for f in fields if current.claims.get(f) != old.get(f)]
        review = [f for f in fields if f in facts and facts[f].status != "recorded"]
        if (
            product in ("path", "directory")
            and (not current.pin or current.disputed)
            and "place" not in review
        ):
            review.append("place")
        if product == "path" and "crossing" not in facts:
            review.append("crossing")
        if product == "photoResult" and "photoResult" not in facts and not changed:
            continue
        ids = [facts[f].id for f in fields if f in facts]
        ledger.append(
            "tool",
            producer="dependency-review",
            payload={"product": product, "depends_on": ids, "revision": current.revision},
        )
        outputs.append(Assessment(product=product, depends_on=ids, changed=changed, review=review))
    return Review(
        revision=current.revision, issued=now, evidence=list(facts.values()), outputs=outputs
    )


def review_router() -> APIRouter:
    router = APIRouter()
    limit = RateLimiter(60)

    @router.post("/review")
    def review(body: Comparison, request: Request) -> Review:
        if not limit.allow(request.client.host if request.client else "unknown"):
            raise HTTPException(429, "Wait before another review.")
        return assess(body, datetime.now(UTC))

    return router
