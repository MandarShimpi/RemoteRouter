from app.pipeline.normalize import clean_text, html_to_text, normalize_jobicy
from app.pipeline.relevance import is_technology_relevant
from app.models import utcnow


def test_brand_design_is_rejected_even_with_tech_words_in_description():
    assert not is_technology_relevant(
        "Senior Brand Designer, Systems & AI", "Work with React, Python and LLMs"
    )
    assert not is_technology_relevant("Social & Motion Brand Designer", "Figma, Python")


def test_non_technology_roles_are_rejected():
    for title in (
        "Enterprise Account Executive - Chicago",
        "Sales Development Representative",
        "Head of Legal & Compliance",
        "Senior Product Designer",
        "Technical Project Manager",
    ):
        assert not is_technology_relevant(title, "Python, Docker, AWS"), title


def test_technology_titles_are_kept():
    for title in (
        "Staff AI Engineer - Grafana AI/ML | United Kingdom | Remote",
        "Senior MLOps Engineer - Edge",
        "AI Software Engineer (m/f/d)",
        "Backend Developer",
        "Staff Data Scientist",
        "Security Lead (Remote)",
        "QA Automation Engineer",
        "Systems Administrator",
        "Director, Solutions Architecture - Enterprise",
        "Incident Commander, Detection & Response - APAC",
        "Manager of Statistical Programming",
        "Manager of Bioinformatics (Oncology Product Development)",
    ):
        assert is_technology_relevant(title), title


def test_sales_engineer_is_kept_despite_non_tech_word():
    assert is_technology_relevant("Sales Engineer")


def test_vague_title_requires_two_distinct_tech_terms():
    assert not is_technology_relevant("Rockstar Ninja", "We use Python daily")
    assert is_technology_relevant("Rockstar Ninja", "We use Python and Kubernetes")


def test_source_tags_can_supply_evidence():
    assert is_technology_relevant("Mystery Role", "", ["Python", "PostgreSQL"])


def test_real_fixture_yields_three_technology_listings(jobicy_payload):
    titles = [clean_text(row["jobTitle"]) for row in jobicy_payload["jobs"]]
    assert sum(is_technology_relevant(title) for title in titles) == 3

    normalized = [
        normalize_jobicy(row, fetched_at=utcnow()) for row in jobicy_payload["jobs"]
    ]
    kept = [
        job
        for job in normalized
        if job is not None
        and is_technology_relevant(job.title, job.description_text, job.source_tags)
    ]
    assert {job.id for job in kept} == {
        "jobicy:167406",
        "jobicy:167194",
        "jobicy:167184",
    }


def test_html_description_does_not_break_relevance(jobicy_payload):
    raw = next(row for row in jobicy_payload["jobs"] if row["id"] == 167406)
    description = html_to_text(raw["jobDescription"])
    assert is_technology_relevant(clean_text(raw["jobTitle"]), description)
