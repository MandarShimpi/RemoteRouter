from app.models import Salary
from app.pipeline.dedupe import canonical_url_key, dedupe_jobs


def make_job(sample_job, **updates):
    return sample_job.model_copy(update=updates)


def test_canonical_url_key_strips_tracking_and_case():
    a = canonical_url_key("https://Jobicy.com/jobs/1/?utm_source=x&id=7")
    b = canonical_url_key("http://jobicy.com/jobs/1?id=7")
    assert a != b  # scheme is part of identity
    assert canonical_url_key("https://jobicy.com/jobs/1/?utm_source=a") == canonical_url_key(
        "https://jobicy.com/jobs/1"
    )
    assert canonical_url_key("javascript:alert(1)") == ""


def test_same_canonical_url_is_merged_and_attribution_kept(sample_job):
    first = make_job(
        sample_job,
        id="jobicy:1",
        source="Jobicy",
        source_url="https://jobicy.com/jobs/1?utm_source=newsletter",
        apply_url="https://jobicy.com/jobs/1",
        description_text="",
    )
    second = make_job(
        sample_job,
        id="remoteok:1",
        source="RemoteOK",
        source_url="https://jobicy.com/jobs/1",
        apply_url="https://jobicy.com/jobs/1",
        description_text="A much longer description " * 20,
    )

    unique, duplicates = dedupe_jobs([first, second])

    assert len(unique) == 1
    assert duplicates == 1
    assert {ref.source for ref in unique[0].also_sources} == {"Jobicy", "RemoteOK"}
    # Original URLs are preserved even though the canonical keys matched.
    assert {ref.source_url for ref in unique[0].also_sources} == {
        "https://jobicy.com/jobs/1?utm_source=newsletter",
        "https://jobicy.com/jobs/1",
    }
    # The richer record becomes the primary.
    assert unique[0].id == "remoteok:1"


def test_title_company_location_key_merges_across_sources(sample_job):
    first = make_job(
        sample_job,
        id="jobicy:2",
        source="Jobicy",
        source_url="https://jobicy.com/jobs/2",
        title="Senior Backend Engineer",
        company="Acme Corp",
        location="Remote - EU",
    )
    second = make_job(
        sample_job,
        id="arbeitnow:2",
        source="Arbeitnow",
        source_url="https://arbeitnow.com/jobs/2",
        title="senior  backend engineer!",
        company="ACME CORP.",
        location="remote eu",
    )

    unique, duplicates = dedupe_jobs([first, second])

    assert len(unique) == 1
    assert duplicates == 1
    assert len(unique[0].also_sources) == 2


def test_fuzzy_is_secondary_safeguard(sample_job):
    first = make_job(
        sample_job,
        id="wwr:3",
        source="We Work Remotely",
        source_url="https://weworkremotely.com/jobs/3",
        title="Data Platform Engineer",
        company="Climavision",
        location="USA Only",
    )
    second = make_job(
        sample_job,
        id="jobicy:3",
        source="Jobicy",
        source_url="https://jobicy.com/jobs/3",
        title="Data Platform Engineer ",
        company="Climavision",
        location="USA Only",
    )

    unique, duplicates = dedupe_jobs([first, second])

    assert len(unique) == 1
    assert duplicates == 1


def test_unrelated_jobs_are_not_merged(sample_job):
    jobs = [
        make_job(sample_job, id="a", source_url="https://a/1", title="Backend Engineer", company="Acme", location="EU", experience="Senior"),
        make_job(sample_job, id="b", source_url="https://b/1", title="Frontend Engineer", company="Acme", location="EU", experience="Senior"),
        make_job(sample_job, id="c", source_url="https://c/1", title="Backend Engineer", company="Other Co", location="EU", experience="Senior"),
        make_job(sample_job, id="d", source_url="https://d/1", title="Backend Engineer", company="Acme", location="US", experience="Senior"),
        make_job(sample_job, id="e", source_url="https://e/1", title="Backend Engineer", company="Acme", location="EU", experience="Junior"),
    ]

    unique, duplicates = dedupe_jobs(jobs)

    assert len(unique) == 5
    assert duplicates == 0


def test_transitive_duplicates_are_merged(sample_job):
    first = make_job(sample_job, id="a", source="Jobicy", source_url="https://jobicy.com/a", title="Platform Engineer", company="Acme", location="EU")
    second = make_job(sample_job, id="b", source="RemoteOK", source_url="https://remoteok.com/b", title="Platform Engineer", company="Acme", location="EU")
    third = make_job(sample_job, id="c", source="Arbeitnow", source_url="https://arbeitnow.com/c?utm_source=x", title="Platform Engineer", company="Acme", location="EU")

    unique, duplicates = dedupe_jobs([first, second, third])

    assert len(unique) == 1
    assert duplicates == 2
    assert {ref.source for ref in unique[0].also_sources} == {"Jobicy", "RemoteOK", "Arbeitnow"}


def test_salary_is_preserved_on_primary(sample_job):
    rich = make_job(sample_job, id="rich", salary=Salary(min=100, max=200, currency="EUR", period="yearly"))
    plain = make_job(sample_job, id="plain", salary=None)

    unique, _ = dedupe_jobs([plain, rich])

    assert unique[0].id == "rich"
    assert unique[0].salary is not None
    assert unique[0].salary.currency == "EUR"
