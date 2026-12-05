import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ApiProvider } from './components/ApiProvider';
import Navigation from './components/Navigation';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import JobsPage from './pages/JobsPage';
import JobDetails from './pages/JobDetails';

const App: React.FC = () => {
  return (
    <Router>
      <ApiProvider>
        <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-950 transition-colors">
          <Navigation />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/jobs" element={<JobsPage />} />
              <Route path="/jobs/:jobId" element={<JobDetails />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </ApiProvider>
    </Router>
  );
};

export default App;