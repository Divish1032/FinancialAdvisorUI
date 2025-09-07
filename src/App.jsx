import React, { useState } from 'react';
import HomePage from './components/HomePage.jsx';
import StockAdvisorPage from './components/StockAdvisorPage.jsx';
import InvestmentPlannerPage from './components/InvestmentPlannerPage.jsx';

const App = () => {
  const [currentPage, setCurrentPage] = useState('home');

  const navigateToPage = (page) => {
    setCurrentPage(page);
  };

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'stock-advisor':
        return <StockAdvisorPage />;
      case 'investment-planner':
        return <InvestmentPlannerPage />;
      default:
        return (
          <HomePage
            onNavigateToStockAdvisor={() => navigateToPage('stock-advisor')}
            onNavigateToInvestmentPlanner={() => navigateToPage('investment-planner')}
          />
        );
    }
  };

  return (
    <div className="min-h-screen">
      {/* Navigation Header */}
      {currentPage !== 'home' && (
        <nav className="bg-gray-800/90 backdrop-blur-sm border-b border-gray-700/50 p-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <button
              onClick={() => navigateToPage('home')}
              className="text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-2 transition-colors duration-200"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Home
            </button>
            
            <div className="flex gap-4">
              <button
                onClick={() => navigateToPage('stock-advisor')}
                className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                  currentPage === 'stock-advisor'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:text-white hover:bg-gray-700'
                }`}
              >
                Stock Analysis
              </button>
              <button
                onClick={() => navigateToPage('investment-planner')}
                className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                  currentPage === 'investment-planner'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-300 hover:text-white hover:bg-gray-700'
                }`}
              >
                Investment Planner
              </button>
            </div>
          </div>
        </nav>
      )}

      {/* Main Content */}
      {renderCurrentPage()}
    </div>
  );
};

export default App;