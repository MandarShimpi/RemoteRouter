import { Hero } from '@/components/Hero'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { Stats } from '@/components/Stats'
import { Showcase } from '@/components/Showcase'
import { HowItWorks } from '@/components/HowItWorks'
import { Features } from '@/components/Features'
import { WhyUs } from '@/components/WhyUs'
import { Hub3D } from '@/components/Hub3D'
import { ResumeDrop } from '@/components/ResumeDrop'
import { LiveJobs } from '@/components/LiveJobs'
import { Roles } from '@/components/Roles'
import { Faq } from '@/components/Faq'

export function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#080e0b', color: '#edf6ef' }}>
      <Navbar />
      <Hero />
      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {Array.from({ length: 2 }).map((_, i) => (
            <span key={i} style={{ display: 'inline-flex', gap: 28, alignItems: 'center' }}>
              <span>Jobicy <span className="dot" /></span>
              <span>RemoteOK <span className="dot" /></span>
              <span>We Work Remotely <span className="dot" /></span>
              <span>Arbeitnow <span className="dot" /></span>
              <span>Live remote roles <span className="dot" /></span>
              <span>Deduped feed <span className="dot" /></span>
              <span>Direct apply links <span className="dot" /></span>
              <span>No sign-up <span className="dot" /></span>
            </span>
          ))}
        </div>
      </div>
      <Stats />
      <Showcase />
      <HowItWorks />
      <Features />
      <WhyUs />
      <Hub3D />
      <ResumeDrop />
      <LiveJobs />
      <Roles />
      <Faq />
      <section style={{ padding: '72px 0', background: 'linear-gradient(180deg, #0a120f 0%, #080e0b 100%)', borderTop: '1px solid #13261d' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', textAlign: 'center' }}>
          <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>Ready?</p>
          <h2 style={{ fontSize: 'clamp(30px, 5vw, 52px)', lineHeight: 1.05, margin: '0 0 16px', fontWeight: 800, letterSpacing: '-0.03em' }}>
            Your next role is one route away.
          </h2>
          <p style={{ color: '#9ca3af', fontSize: 18, lineHeight: 1.8, margin: '0 auto 28px', maxWidth: 560 }}>
            Browse the live board — no sign-up, no noise.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href="/jobs" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '0 22px', borderRadius: 999, background: '#34d399', color: '#052e1a', fontWeight: 700, textDecoration: 'none' }}>
              Explore jobs →
            </a>
            <a href="/#how" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '0 22px', borderRadius: 999, border: '1px solid #294235', color: '#edf6ef', textDecoration: 'none', background: 'rgba(255,255,255,0.02)' }}>
              See the route
            </a>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  )
}
