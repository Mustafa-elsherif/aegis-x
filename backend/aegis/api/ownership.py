"""Short-lived, resource-specific access for same-origin, account-free sessions."""

import hashlib
import hmac
import secrets
import time

from fastapi import Request, Response

_SECRET = secrets.token_bytes(32)
LIFETIME = 3600


def _signature(resource: str, expiry: str) -> str:
    return hmac.new(_SECRET, f"{resource}:{expiry}".encode(), hashlib.sha256).hexdigest()


def grant(request: Request, response: Response, resource: str) -> None:
    expiry = str(int(time.time()) + LIFETIME)
    response.set_cookie(
        "ax-" + resource,
        expiry + "." + _signature(resource, expiry),
        max_age=LIFETIME,
        path="/api/v1",
        secure=request.url.scheme == "https",
        httponly=True,
        samesite="strict",
    )


def owns(request: Request, resource: str) -> bool:
    token = request.cookies.get("ax-" + resource, "")
    expiry, _, signature = token.partition(".")
    return (
        len(expiry) == 10
        and expiry.isascii()
        and expiry.isdigit()
        and int(expiry) > time.time()
        and signature.isascii()
        and hmac.compare_digest(signature, _signature(resource, expiry))
    )
