"""Explicit technology-relevance gate for broad job feeds.

Taxonomy and a few keywords are not enough: feeds routinely contain data entry,
research coordination, test proctoring and web content roles. This module uses
a conservative, inspectable rule set with no LLM or paid API:

1. Obvious non-technology role titles are rejected unless they also name a
   strong technology role ("Sales Engineer" is kept).
2. Strong technical titles are accepted outright.
3. Ambiguous words (data, research, test, web, platform, systems, ...) never
   count as evidence on their own; they require at least two distinct
   technology terms from the title, description or source tags.
"""

from __future__ import annotations

import re
from typing import Iterable

NON_TECH_TITLE = re.compile(
    r"\b(?:"
    r"brand|graphic|motion|visual|designer|design lead|art director|illustrator|"
    r"account executive|account manager|sales|business development|marketing|"
    r"recruiter|recruiting|talent acquisition|human resources|\bhr\b|"
    r"copywriter|writer|editor|journalist|content strategist|content analyst|"
    r"web content|data entry|proctor|coordinator|"
    r"customer success|customer support|support specialist|"
    r"accountant|lawyer|legal|paralegal|therapist|physician|nurse|"
    r"medical monitor|clinical|pharmaceutical|financial advisory|"
    r"capture manager|compensation|total rewards|law enforcement|"
    r"civil|structural|forensic|mechanical|electrical|transmission|"
    r"chemical|environmental|industrial|manufacturing|construction|"
    r"teacher|trainer|coach|"
    r"project manager|program manager|product manager|operations|"
    r"consultant|administrator|assistant"
    r")\b",
    re.IGNORECASE,
)

# Narrower whitelist used to override an otherwise non-technology title.
# Bare "AI" or "engineer" is deliberately not enough (e.g. "Brand Designer,
# Systems & AI" or "Civil Engineer" must stay rejected).
EXPLICIT_TECH_OVERRIDE = re.compile(
    r"\b(?:"
    r"software|backend|frontend|full[ -]?stack|"
    r"data engineer|data scientist|machine learning engineer|\bml engineer\b|"
    r"devops engineer|site reliability engineer|\bsre\b|cloud engineer|"
    r"platform engineer|security engineer|cybersecurity engineer|"
    r"qa engineer|sdet|sales engineer|solutions? architect|"
    r"systems? administrator|"
    r"bioinformatics|statistical programming|programming|developer"
    r")\b",
    re.IGNORECASE,
)

STRONG_TECH_TITLE = re.compile(
    r"\b(?:"
    r"engineer|engineering|developer|programmer|programming|"
    r"architect(?:ure|ural|ing|s)?|scientist|bioinformatics|"
    r"devops|sre|mlops|dataops|qa|sdet|dba|systems? administrator"
    r")\b",
    re.IGNORECASE,
)

# Terms that are technology-specific enough to accept a title on their own.
CLEAR_TECH_TITLE = re.compile(
    r"\b(?:"
    r"software|backend|back-end|frontend|front-end|full[ -]?stack|"
    r"infrastructure|cloud|machine[ -]?learning|\bml\b|\bai\b|"
    r"security|cybersecurity|infosec|penetration|"
    r"incident|detection|response|threat|vulnerability|forensic|siem|"
    r"database|network|embedded|ios|android|mobile|kubernetes|linux"
    r")\b",
    re.IGNORECASE,
)

# Ambiguous on their own: require supporting technical evidence below.
AMBIGUOUS_TITLE = re.compile(
    r"\b(?:data|analytics|research|test|testing|web|platform|systems?)\b",
    re.IGNORECASE,
)

TECH_TERM_PATTERNS = tuple(
    re.compile(r"\b" + re.escape(term) + r"\b", re.IGNORECASE)
    for term in (
        "python", "java", "javascript", "typescript", "react", "node",
        "django", "fastapi", "flask", "spring", "golang", "rust", "ruby",
        "php", "sql", "postgresql", "mysql", "mongodb", "redis",
        "docker", "kubernetes", "terraform", "aws", "azure", "gcp",
        "pytorch", "tensorflow", "langchain", "rag", "llm", "git",
        "linux", "api", "microservices", "kafka", "spark", "airflow",
        "pandas", "numpy", "graphql", "rest", "jenkins", "ansible",
        "prometheus", "grafana", "etl", "embeddings", "vector",
        "databases", "backend", "frontend", "devops", "architecture",
        "incident", "detection", "response", "siem", "threat", "vulnerability",
        "bioinformatics",
    )
)


def is_technology_relevant(
    title: str,
    description_text: str = "",
    source_tags: Iterable[str] | None = None,
) -> bool:
    """Return True only when the listing shows real technology evidence."""
    title = title or ""
    if NON_TECH_TITLE.search(title) and not EXPLICIT_TECH_OVERRIDE.search(title):
        return False
    if STRONG_TECH_TITLE.search(title) or CLEAR_TECH_TITLE.search(title):
        return True

    # Ambiguous titles fall through to the same evidence requirement as any
    # other unrecognized title: two distinct technical terms.
    text = " ".join([title, description_text or "", " ".join(source_tags or [])])
    evidence = sum(1 for pattern in TECH_TERM_PATTERNS if pattern.search(text))
    return evidence >= 2
