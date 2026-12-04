"""Explicit technology-relevance gate for taxonomy-broad job feeds.

Jobicy's industry filter is helpful but not sufficient: a "Creative & Design"
or "Software Engineering" feed can still contain brand, sales or marketing
roles. This module applies a controlled, inspectable rule set so non-technology
listings never enter the job store. It is intentionally rule-based (no NLP) so
the decision can be explained and tested.
"""

from __future__ import annotations

import re
from typing import Iterable

NON_TECH_TITLE = re.compile(
    r"\b(?:"
    r"brand|graphic|motion|visual|designer|design lead|art director|illustrator|"
    r"account executive|account manager|sales|business development|marketing|"
    r"recruiter|recruiting|talent acquisition|human resources|\bhr\b|"
    r"copywriter|writer|editor|journalist|content strategist|"
    r"customer success|customer support|support specialist|"
    r"accountant|lawyer|legal|paralegal|therapist|physician|nurse|"
    r"teacher|trainer|coach|"
    r"project manager|program manager|product manager|operations|"
    r"consultant|administrator|assistant"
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

BROAD_TECH_TITLE = re.compile(
    r"\b(?:"
    r"software|backend|back-end|frontend|front-end|full[ -]?stack|web|"
    r"platform|systems?|infrastructure|cloud|data|analytics|"
    r"machine[ -]?learning|\bml\b|\bai\b|"
    r"security|cybersecurity|infosec|penetration|"
    r"incident|detection|response|threat|vulnerability|forensic|siem|"
    r"test|testing|database|research|network|embedded|"
    r"ios|android|mobile|kubernetes|linux"
    r")\b",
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
    """Return True only when the listing shows real technology evidence.

    Rules, in order:
    1. An obviously non-technology title wins unless it also names a strong
       technology role (e.g. "Sales Engineer" is kept).
    2. A recognized technology role/title is kept.
    3. Otherwise require at least two distinct technology terms in the
       title, description or source tags.
    """
    title = title or ""
    if NON_TECH_TITLE.search(title) and not STRONG_TECH_TITLE.search(title):
        return False
    if STRONG_TECH_TITLE.search(title) or BROAD_TECH_TITLE.search(title):
        return True

    text = " ".join([title, description_text or "", " ".join(source_tags or [])])
    return sum(1 for pattern in TECH_TERM_PATTERNS if pattern.search(text)) >= 2
