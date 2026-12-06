import httpx

from aegis.api.city import OVERPASS_URLS, osm_profile, parse_overpass

LISBON = (38.7223, -9.1393)
ANSWER = {
    "elements": [
        {"type": "count", "id": 0, "tags": {"nodes": "0", "ways": "42", "total": "42"}},
        {
            "type": "way",
            "id": 7,
            "center": {"lat": 38.73, "lon": -9.14},
            "tags": {"amenity": "hospital", "name": "Hospital de Santa Maria"},
        },
        {"type": "node", "id": 3, "lat": 38.7224, "lon": -9.1394, "tags": {"amenity": "hospital"}},
        {"type": "relation", "id": 9, "tags": {"amenity": "hospital"}},
    ]
}


def test_parse_overpass_counts_roads_and_sorts_hospitals_by_distance() -> None:
    profile = parse_overpass(*LISBON, ANSWER)
    assert profile.source == "openstreetmap"
    assert not profile.covered
    assert profile.twin_id is None
    assert profile.residents is None
    assert profile.road_segments == 42
    assert [h.id for h in profile.hospitals] == ["osm-node-3", "osm-way-7"]
    assert profile.hospitals[1].name == "Hospital de Santa Maria"
    assert profile.hospitals[0].distance_m < profile.hospitals[1].distance_m
    assert not any(h.burn_capable for h in profile.hospitals)
    assert {a.twin_id for a in profile.covered_areas} >= {"cairo", "warraq-2026"}


def test_osm_profile_queries_overpass_around_the_point() -> None:
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, json=ANSWER)

    http = httpx.Client(transport=httpx.MockTransport(handler))
    profile = osm_profile(http, 51.5072, -0.1276)
    assert profile.source == "openstreetmap"
    assert profile.hospital_count == 2
    assert str(seen[0].url) == OVERPASS_URLS[0]
    assert b"around%3A1000%2C51.5072%2C-0.1276" in seen[0].content
    # A second click in the same ~100 m cell is answered from the cache.
    again = osm_profile(http, 51.50721, -0.12761)
    assert len(seen) == 1
    assert (again.lat, again.lon) == (51.50721, -0.12761)


def test_osm_profile_falls_back_to_the_mirror_when_the_main_server_is_busy() -> None:
    hosts: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        hosts.append(request.url.host)
        busy = request.url.host == httpx.URL(OVERPASS_URLS[0]).host
        return httpx.Response(502) if busy else httpx.Response(200, json=ANSWER)

    http = httpx.Client(transport=httpx.MockTransport(handler))
    profile = osm_profile(http, 48.8566, 2.3522)
    assert profile.source == "openstreetmap"
    assert hosts == [httpx.URL(u).host for u in OVERPASS_URLS]


def test_osm_profile_degrades_when_overpass_is_down() -> None:
    down = httpx.Client(transport=httpx.MockTransport(lambda r: httpx.Response(504)))
    profile = osm_profile(down, -1.2921, 36.8219)
    assert profile.source == "none"
    assert profile.road_segments == 0
    assert profile.hospitals == []
    assert profile.covered_areas
