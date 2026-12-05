import React from 'react';
import { X, Moon, Sun, Filter, SortAsc, SortDesc } from 'lucide-react';

interface HeroProps {
  isDark?: boolean;
  toggleTheme?: () => void;
}

const Hero: React.FC<HeroProps> = ({ isDark = false, toggleTheme }) => {
  return (
    <section className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center justify-between py-8">
          <div className="flex items-center gap-3">
            <Moon className="h-6 w-6 text-gray-600 hover:text-primary transition-colors" />
            <span className="font-xl font-medium text-gray-900">RemoteRouter</span>
          </div>

          <div className="hidden lg:block items-center gap-4">
            <Filter className="h-5 w-5 text-gray-500" />
            <span className="text-sm text-gray-500">Featured jobs</span>

            <SortAsc className="h-4 w-4 text-gray-500 hover:text-primary transition-colors" />
            <span className="text-sm text-gray-500">Sort: Newest</span>

            <Sun className="h-5 w-5 text-gray-500 hidden lg:block hover:text-primary" />
            <Moon className="h-5 w-5 text-gray-500 lg:hidden" />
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

        <div className="lg:pt-16 lg:pb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4 line-clamp-2">
            Find the perfect remote job
          </h1>
          <p className="text-lg text-gray-500 mb-6 line-clamp-3">
            We connect talented developers with top companies around the world.
            All positions are remote-first with competitive salaries and benefits.
          </p>

          <div className="flex gap-3">
            <SortDesc className="h-4 w-4 text-gray-500 hover:text-primary transition-colors" />
            <SortAsc className="h-4 w-4 text-gray-500 hover:text-primary transition-colors" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;