from backend.app.api.v1.chain import report_hash


def test_report_hash_is_deterministic():
    report = {"trace_id": "trace_1", "result": {"a": 1, "b": 2}}
    assert report_hash(report) == report_hash(report)


def test_report_hash_changes_when_one_value_changes():
    assert report_hash({"x": "a"}) != report_hash({"x": "b"})
