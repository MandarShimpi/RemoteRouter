import React from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { LandingPage } from '@/pages/LandingPage'
import { PrivacyPage } from '@/pages/LegalPage'
import { TermsPage } from '@/pages/LegalPage'
import { useGlobalReveal } from '@/hooks/useAnimations'

function Shell() {
  const location = useLocation()
  useGlobalReveal(location.pathname)
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  )
}

export default App