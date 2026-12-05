import React from 'react';
import { Link } from 'react-router-dom';
import { Globe2 } from 'lucide-react';

const Navigation: React.FC = () => {
  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          <Link to="/" className="flex items-center gap-2" aria-label="RemoteRouter home">
            <Globe2 className="h-5 w-5 text-blue-600" />
            <span className="font-semibold text-gray-900">RemoteRouter</span>
          </Link>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-gray-500">
              Remote technology jobs, aggregated
            </span>
            <a
              href="https://remoterouter-1.onrender.com/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-gray-500 hover:text-blue-600 transition-colors"
            >
              API Docs
            </a>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;