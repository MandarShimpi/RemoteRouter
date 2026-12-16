from app.api.routes import apply_job_filters, filter_jobs, sort_jobs


class J:
    def __init__(self, id, title, company='Co', source_tags=None, description_text='', category='Software Dev', source='Test', remote=True, location='Remote', experience=None, job_type=None, posted_at=None, expires_at=None):
        self.id = id
        self.title = title
        self.company = company
        self.source_tags = source_tags or []
        self.description_text = description_text
        self.category = category
        self.source = source
        self.remote = remote
        self.location = location
        self.experience = experience
        self.job_type = job_type
        self.posted_at = posted_at
        self.expires_at = expires_at
        self.salary = None
        self.apply_url = 'https://example.com'
        self.source_url = 'https://example.com'
        self.also_sources = []


def test_match_any_returns_jobs_matching_any_token():
    jobs = [
        J('1', 'Python Backend Engineer', description_text='Django APIs'),
        J('2', 'Frontend React Developer', description_text='TypeScript UI'),
        J('3', 'Data Analyst', description_text='SQL dashboards'),
    ]
    out = filter_jobs(jobs, query='python react', match='any')
    assert [j.id for j in out] == ['1', '2']


def test_match_all_requires_every_token():
    jobs = [
        J('1', 'Python Backend Engineer', description_text='Django APIs'),
        J('2', 'Python React Engineer', description_text='Full stack'),
    ]
    out = filter_jobs(jobs, query='python react', match='all')
    assert [j.id for j in out] == ['2']


def test_relevance_ranks_query_overlap_higher():
    jobs = [
        J('1', 'Backend Engineer', description_text='python sql pandas', source_tags=['python']),
        J('2', 'Python Data Engineer', description_text='python pandas numpy sql', source_tags=['python', 'sql']),
        J('3', 'Frontend Engineer', description_text='react typescript'),
    ]
    result = apply_job_filters(jobs, query='python pandas sql', match='any', sort_by='relevance')
    ids = [j.id for j in result['jobs']]
    assert ids[0] == '2'
    assert '3' not in ids


def test_match_any_api_param(client=None):
    # lightweight direct call style check via apply_job_filters
    jobs = [J('1', 'Java Developer', description_text='spring'), J('2', 'Go Developer', description_text='golang')]
    result = apply_job_filters(jobs, query='java python', match='any', sort_by='relevance')
    assert result['total'] == 1
    assert result['jobs'][0].id == '1'
