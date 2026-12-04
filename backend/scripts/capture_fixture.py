"""Capture a small real Jobicy response for offline tests (run manually)."""

import json
from pathlib import Path

import httpx

INDUSTRIES = "engineering,data-science,admin,cybersecurity,qa-testing,design-multimedia,web-app-design"


def main() -> None:
    response = httpx.get(
        "https://jobicy.com/api/jobs",
        params={"count": 5, "industry": INDUSTRIES},
        headers={
            "Accept": "application/json",
            "User-Agent": "RemoteRouter/0.1 (test fixture capture)",
        },
        timeout=20.0,
    )
    response.raise_for_status()
    data = response.json()
    data["jobs"] = (data.get("jobs") or [])[:5]
    data["nextCursor"] = None
    data["hasMore"] = False

    target = Path(__file__).resolve().parents[1] / "tests" / "fixtures" / "jobicy_sample.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {target} with {len(data['jobs'])} real listings")


if __name__ == "__main__":
    main()
