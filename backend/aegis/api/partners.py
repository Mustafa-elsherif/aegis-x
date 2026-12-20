"""Local protocol exercise only. No transport, credentials or dispatch endpoint."""

from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field


class Capability(BaseModel):
    enabled: Literal[False] = False
    channel: Literal["none"] = "none"
    receipt: Literal[False] = False


class SandboxRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    destination: Literal["local-test"]
    key: UUID
    revision: int = Field(ge=1)
    consent: bool
    approved: bool
    expires: AwareDatetime


class LocalReview:
    """Exercise transitions in tests. A timeout never implies receipt or safe retry."""

    def __init__(self) -> None:
        self.requests: dict[UUID, SandboxRequest] = {}
        self.audit: list[tuple[datetime, UUID, str]] = []

    def review(self, draft: SandboxRequest) -> str:
        now = datetime.now(UTC)
        if not draft.approved or not draft.consent or draft.expires <= now:
            raise ValueError("Missing consent, approval or expired revision")
        if draft.key in self.requests:
            if self.requests[draft.key] != draft:
                raise ValueError("Different revision under the same key")
            return "reconcile"
        self.requests[draft.key] = draft
        self.audit.append((now, draft.key, "approved-local"))
        self.audit.append((now, draft.key, "reconcile"))
        return "reconcile"
