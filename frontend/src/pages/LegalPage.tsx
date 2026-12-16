import React from 'react'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'

type Section = [string, string | string[]]

const PRIVACY: Section[] = [
  ['What we store', 'RemoteRouter keeps no account, no profile and no personal data about you. We do not issue cookies for tracking and we do not run third-party analytics.'],
  ['What we fetch', 'We only read public job listings from our source boards (Jobicy, RemoteOK, We Work Remotely and Arbeitnow). Those boards own their own content and their own privacy policies.'],
  ['Your resume', 'The "Match me" resume tool reads your file locally in your browser to extract keywords for matching. Your file is not uploaded or stored by RemoteRouter. When you leave the page, it is gone.'],
  ['Logs', 'The API keeps minimal, anonymous request logs (route, status code, timestamp) to keep the service healthy. These contain no personal identifiers.'],
  ['Cookies', 'We use no advertising or cross-site tracking cookies. Any local storage is limited to UI preferences for the job board filters.'],
  ['Contact', 'Questions about this policy? Reach out via GitHub at github.com/MandarShimpi (linked in the footer).'],
]

const TERMS: Section[] = [
  ['Using RemoteRouter', 'RemoteRouter is provided as a convenience to help you discover remote technology roles. Use it for lawful purposes only and do not attempt to overload, scrape, or disrupt the service.'],
  ['Listings and links', 'Job listings are pulled from third-party public boards. We do not verify every posting, and we are not the employer. Apply links point to the original source or employer — you deal with them directly.'],
  ['No warranty', 'The service is provided "as is", without warranty of any kind. We do not guarantee that listings are accurate, current, or that any role is still open.'],
  ['Availability', 'We may pause, update or remove the service at any time, and we do not guarantee uninterrupted availability.'],
  ['Changes', 'These terms may change as the product evolves. Continued use of the service after a change means you accept the updated terms.'],
  ['Contact', 'Questions about these terms? Reach out via GitHub at github.com/MandarShimpi (linked in the footer).'],
]

function Legal({ title, lede, sections }: { title: string; lede: string; sections: Section[] }) {
  return (
    <div className="legal">
      <Navbar />
      <main className="wrap legal-c">
        <header className="legal-h">
          <span className="kicker">Legal</span>
          <h1>{title}</h1>
          <p>{lede}</p>
        </header>
        <div className="legal-list">
          {sections.map(([h, body]) => (
            <section key={h}>
              <h2>{h}</h2>
              {Array.isArray(body)
                ? <ul>{body.map((b) => <li key={b}>{b}</li>)}</ul>
                : <p>{body}</p>}
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}

export const PrivacyPage: React.FC = () => (
  <Legal title="Privacy Policy" lede="Short version: we do not store you. At all." sections={PRIVACY} />
)

export const TermsPage: React.FC = () => (
  <Legal title="Terms of Service" lede="What you can expect from RemoteRouter, and what it expects from you." sections={TERMS} />
)
