import logging

from aegis.agents.medical import load_capabilities


def _write(tmp_path, body):
    p = tmp_path / "caps.yaml"
    p.write_text(body, encoding="utf-8")
    return p


def test_indexes_by_id_and_names(tmp_path):
    caps = load_capabilities(
        _write(
            tmp_path,
            """
capabilities:
  - hospital_id: h1
    name: Alpha
    name_en: Alpha
    name_ar: ألفا
    burn_unit: true
    surge_capacity: 20
""",
        )
    )
    assert caps["h1"] is caps["Alpha"] is caps["ألفا"]
    assert caps["h1"].burn_unit is True


def test_same_row_aliases_do_not_warn(tmp_path, caplog):
    with caplog.at_level(logging.WARNING, logger="aegis.agents.medical"):
        load_capabilities(
            _write(
                tmp_path,
                """
capabilities:
  - {hospital_id: h1, name: Alpha, name_en: Alpha}
""",
            )
        )
    assert not caplog.records


def test_name_collision_across_hospitals_warns(tmp_path, caplog):
    with caplog.at_level(logging.WARNING, logger="aegis.agents.medical"):
        caps = load_capabilities(
            _write(
                tmp_path,
                """
capabilities:
  - {hospital_id: h1, name: General Hospital, surge_capacity: 5}
  - {hospital_id: h2, name: General Hospital, surge_capacity: 9}
""",
            )
        )
    assert any("General Hospital" in r.getMessage() for r in caplog.records)
    assert caps["h1"].surge_capacity == 5
    assert caps["h2"].surge_capacity == 9
    assert caps["General Hospital"].surge_capacity == 5
