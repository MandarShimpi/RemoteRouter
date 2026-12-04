"""Capture small real responses for all four providers (run manually).

One request per provider. Fixtures are truncated to a handful of records and
are used by the offline test suite; CI never calls live APIs.
"""

import json
import re
import sys
from pathlib import Path

import feedparser
import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import Settings  # noqa: E402
from app.pipeline.normalize import clean_text, html_to_text  # noqa: E402
from app.pipeline.relevance import is_technology_relevant  # noqa: E402

TARGET = Path(__file__).resolve().parents[1] / "tests" / "fixtures"
UA = "Mozilla/5.0 (compatible; RemoteRouter/0.1; test fixture capture)"


def save_json(name: str, data) -> None:
    (TARGET / name).write_text(
        json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"wrote {name}")


def main() -> None:
    TARGET.mkdir(parents=True, exist_ok=True)
    settings = Settings()
    limits = 5

    with httpx.Client(timeout=20.0, headers={"User-Agent": UA}) as client:
        jobicy = client.get(
            settings.jobicy_api_url,
            params={
                "count": limits,
                "industry": "engineering,data-science,admin,cybersecurity,qa-testing",
            },
        )
        jobicy.raise_for_status()
        payload = jobicy.json()
        payload["jobs"] = (payload.get("jobs") or [])[:limits]
        payload["nextCursor"] = None
        payload["hasMore"] = False
        save_json("jobicy_sample.json", payload)

        remoteok = client.get(settings.remoteok_api_url)
        remoteok.raise_for_status()
        rows = remoteok.json()
        notice = [rows[0]] if rows and isinstance(rows[0], dict) and "legal" in rows[0] else []
        relevant = []
        for row in rows[len(notice):]:
            title = clean_text(row.get("position") or row.get("title"))
            tags = [clean_text(tag) for tag in row.get("tags") or []]
            if is_technology_relevant(title, html_to_text(row.get("description")), tags):
                relevant.append(row)
            if len(relevant) >= limits:
                break
        save_json("remoteok_sample.json", notice + relevant[:limits])

        arbeitnow = client.get(settings.arbeitnow_api_url)
        arbeitnow.raise_for_status()
        all_rows = arbeitnow.json().get("data") or []
        remote_rows = [row for row in all_rows if row.get("remote") is True]
        relevant = []
        for row in remote_rows:
            tags = [clean_text(tag) for tag in row.get("tags") or []]
            if is_technology_relevant(
                clean_text(row.get("title")), html_to_text(row.get("description")), tags
            ):
                relevant.append(row)
            if len(relevant) >= limits:
                break
        # Include one non-remote record to exercise the remote-only filter.
        onsite = next((row for row in all_rows if row.get("remote") is not True), None)
        payload = {"data": relevant + ([onsite] if onsite else [])}
        save_json("arbeitnow_sample.json", payload)

        wwr = client.get(settings.wwr_rss_url)
        wwr.raise_for_status()
        text = wwr.text
        first_item = text.find("<item>")
        items = re.findall(r"<item>.*?</item>", text, flags=re.S)
        relevant_items = []
        for item in items:
            parsed = feedparser.parse(f"<rss><channel>{item}</channel></rss>")
            if not parsed.entries:
                continue
            entry = parsed.entries[0]
            role = clean_text(entry.get("title")).partition(":")[2]
            description = html_to_text(entry.get("description") or entry.get("summary"))
            if is_technology_relevant(role, description):
                relevant_items.append(item)
            if len(relevant_items) >= limits:
                break
        irrelevant = next((item for item in items if item not in relevant_items), None)
        selected = relevant_items[:limits] + ([irrelevant] if irrelevant else [])
        if first_item != -1 and selected:
            clipped = text[:first_item] + "".join(selected) + "\n</channel>\n</rss>\n"
        else:
            clipped = text
        (TARGET / "wwr_sample.xml").write_text(clipped, encoding="utf-8")
        print(f"wrote wwr_sample.xml ({len(selected)} items)")


if __name__ == "__main__":
    main()
