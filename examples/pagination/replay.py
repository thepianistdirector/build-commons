"""Replay bounded synthetic examples against local SQLite. No external inputs beyond JSON."""
import json
import sqlite3
import sys

CASES = {
    "tie": ([10, 10, 11], 1),
    "across-pages": ([10, 11, 11, 11, 12], 2),
    "distinct": ([10, 11, 12], 1),
}
SORT = {"ascending": " ORDER BY stamp, id ASC", "mixed": " ORDER BY stamp, id DESC"}
PREDICATE = {
    "time": " WHERE stamp > :stamp",
    "pair": " WHERE (stamp, id) > (:stamp, :id)",
    "mixed": " WHERE stamp > :stamp OR (stamp = :stamp AND id < :id)",
}


def replay(lesson):
    if not isinstance(lesson, dict) or set(lesson) != {"format", "fixture", "order", "cursor"}:
        raise ValueError
    if lesson["format"] != "commons.pagination/1":
        raise ValueError
    times, size = CASES[lesson["fixture"]]
    order = SORT[lesson["order"]]
    where = PREDICATE[lesson["cursor"]]
    db = sqlite3.connect(":memory:")
    try:
        db.execute("CREATE TABLE feed(stamp INTEGER NOT NULL, id INTEGER PRIMARY KEY)")
        db.executemany("INSERT INTO feed VALUES (?, ?)", [(t, i + 1) for i, t in enumerate(times)])
        select = "SELECT stamp, id FROM feed"

        def ids(rows):
            return "".join(chr(64 + i) for _, i in rows)

        expected = ids(db.execute(select + order))
        pages = []
        params = {"size": size}
        for _ in range(len(times) + 1):
            sql = select + (where if pages else "") + order + " LIMIT :size"
            page = db.execute(sql, params).fetchall()
            if not page:
                break
            pages.append(ids(page))
            params["stamp"], params["id"] = page[-1]
        actual = "".join(pages)
        compatible = (lesson["order"], lesson["cursor"]) in {
            ("ascending", "pair"), ("mixed", "mixed")
        }
        reason = "matches" if compatible else "incompatible-order"
        if actual != expected:
            reason = "row-mismatch"
        return dict(expected=expected, actual=actual, pages=pages, reason=reason,
                    verdict="pass" if reason == "matches" else "reject")
    finally:
        db.close()


if __name__ == "__main__":
    try:
        raw = sys.stdin.buffer.read(4097)
        if len(raw) > 4096:
            raise ValueError
        print(json.dumps(replay(json.loads(raw.decode("utf-8-sig")))))
    except (ValueError, KeyError, TypeError, RecursionError):
        print("Invalid lesson", file=sys.stderr)
        sys.exit(2)
