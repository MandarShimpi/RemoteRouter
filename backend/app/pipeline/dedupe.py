"""Cross-source deduplication with attribution preservation.

Priority: canonical original URL, then normalized title+company+location, then
a conservative fuzzy safeguard. Every merged listing's source URL and apply
URL are retained on the surviving job in `also_sources`.
"""

from __future__ import annotations

import re
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from rapidfuzz import fuzz

from app.models import Job, SourceReference

TRACKING_PARAMS = {
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "ref", "source", "fbclid", "gclid",
}


def canonical_url_key(url: str) -> str:
    """Lowercase host/scheme, drop tracking params and trailing slash."""
    if not url:
        return ""
    try:
        parts = urlsplit(url.strip())
    except ValueError:
        return ""
    if not parts.scheme or not parts.netloc:
        return ""
    path = re.sub(r"/+$", "", parts.path) or "/"
    query = sorted(
        (key, value)
        for key, value in parse_qsl(parts.query, keep_blank_values=True)
        if key.lower() not in TRACKING_PARAMS
    )
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), path, urlencode(query), ""))


def _norm(value: str | None) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (value or "").casefold()).strip()


def title_company_location_key(job: Job) -> str:
    return "|".join((_norm(job.title), _norm(job.company), _norm(job.location)))


def _experience_conflict(a: Job, b: Job) -> bool:
    return bool(
        a.experience
        and b.experience
        and a.experience.casefold() != b.experience.casefold()
    )


def _is_fuzzy_duplicate(a: Job, b: Job) -> bool:
    """Fuzzy matching is only a safeguard: require company + level agreement."""
    if _experience_conflict(a, b):
        return False
    if fuzz.ratio(_norm(a.company), _norm(b.company)) < 90:
        return False
    left, right = _norm(a.location), _norm(b.location)
    if left and right and left != right:
        return False
    return fuzz.ratio(_norm(a.title), _norm(b.title)) >= 92


def _completeness(job: Job) -> int:
    return sum(
        (
            bool(job.description_text),
            len(job.description_text) > 200,
            bool(job.salary),
            bool(job.experience),
            bool(job.job_type),
            bool(job.location),
            bool(job.posted_at),
            bool(job.source_tags),
        )
    )


def _reference(job: Job) -> SourceReference:
    return SourceReference(
        source=job.source,
        source_url=job.source_url,
        apply_url=job.apply_url,
        source_id=job.source_id,
    )


def dedupe_jobs(jobs: list[Job]) -> tuple[list[Job], int]:
    """Return unique jobs and the number of duplicate records merged."""
    unique: list[Job] = []
    refs: list[list[SourceReference]] = []
    url_index: dict[str, int] = {}
    key_index: dict[str, int] = {}
    duplicates = 0

    for job in jobs:
        match: int | None = None
        url_key = canonical_url_key(job.source_url)
        if url_key:
            candidate = url_index.get(url_key)
            if candidate is not None and not _experience_conflict(unique[candidate], job):
                match = candidate
        if match is None:
            candidate = key_index.get(title_company_location_key(job))
            if candidate is not None and not _experience_conflict(unique[candidate], job):
                match = candidate
        if match is None:
            for index, existing in enumerate(unique):
                if _is_fuzzy_duplicate(existing, job):
                    match = index
                    break

        reference = _reference(job)
        if match is None:
            unique.append(job)
            refs.append([reference])
            index = len(unique) - 1
        else:
            duplicates += 1
            refs[match].append(reference)
            index = match
            if _completeness(job) > _completeness(unique[match]):
                unique[match] = job  # keep the richer record as primary

        if url_key:
            url_index[url_key] = index
        key_index[title_company_location_key(unique[index])] = index

    for job, source_refs in zip(unique, refs):
        job.also_sources = source_refs
    return unique, duplicates
