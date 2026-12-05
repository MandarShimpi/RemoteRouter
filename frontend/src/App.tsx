import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ApiProvider } from './components/ApiProvider';
import Navigation from './components/Navigation';
import HomePage from './pages/HomePage';
import JobDetails from './pages/JobDetails';

const App: React.FC = () => {
  return (
    <Router>
      <ApiProvider>
        <Navigation />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/jobs" element={<HomePage />} />
          <Route path="/jobs/:jobId" element={<JobDetails />} />
        </Routes>
      </ApiProvider>
    </Router>
  );
};

export default App;