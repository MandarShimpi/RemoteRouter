import React from 'react';
import { Moon, Sun, X } from 'lucide-react';

interface NavigationProps {
  isDark?: boolean;
  toggleTheme?: () => void;
}

const Navigation: React.FC<NavigationProps> = ({ isDark = false, toggleTheme }) => {
  return (
    <nav className="bg-white/80 backdrop-blur-sm border-b border-gray-100/50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <Moon className="h-6 w-6 text-gray-600 hover:text-primary transition-colors" />
            <span className="font-medium text-gray-900">RemoteRouter</span>
          </div>

          <div className="hidden lg:flex items-center gap-6">
            <a href="#"
               className="text-sm text-gray-500 hover:text-primary transition-colors"
               aria-label="Product">
              Product
            </a>
            <a href="#"
               className="text-sm text-gray-500 hover:text-primary transition-colors"
               aria-label="Pricing">
              Pricing
            </a>
            <a href="#"
               className="text-sm text-gray-500 hover:text-primary transition-colors"
               aria-label="Docs">
              Docs
            </a>
          </div>

          <div className="flex items-center gap-3">
            {toggleTheme && (
              <button
                onClick={toggleTheme}
                className="rounded-lg border border-gray-300 px-3 py-1 text-xs text-gray-500 hover:bg-gray-100 transition-colors"
                aria-label="Toggle dark mode"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            )}
            <X className="h-4 w-4 text-gray-400 hover:text-red-500 p-1 rounded-lg transition-colors" />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;