import { Hero } from '@/components/Hero'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { Stats } from '@/components/Stats'
import { HowItWorks } from '@/components/HowItWorks'
import { Hub3D } from '@/components/Hub3D'
import { ResumeDrop } from '@/components/ResumeDrop'
import { LiveJobs } from '@/components/LiveJobs'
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
              <span>Public listings <span className="dot" /></span>
              <span>Deduped feed <span className="dot" /></span>
              <span>Direct apply links <span className="dot" /></span>
            </span>
          ))}
        </div>
      </div>
      <Stats />
      <LiveJobs />
      <HowItWorks />
      <ResumeDrop />
      <Hub3D />
      <Faq />
      <Footer />
    </div>
  )
}
