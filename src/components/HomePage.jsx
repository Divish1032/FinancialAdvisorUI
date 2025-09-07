import React, { useEffect, useState } from 'react';

const HomePage = ({ onNavigateToStockAdvisor, onNavigateToInvestmentPlanner }) => {
  const [isVisible, setIsVisible] = useState(false);

  // Trigger animation on component mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100); // Small delay for smoother animation

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center px-4">
      <div className="max-w-4xl mx-auto text-center">
        
        {/* Main Headline */}
        <h1 className={`text-5xl md:text-6xl font-bold text-white mb-6 transition-all duration-1000 transform ${
          isVisible 
            ? 'opacity-100 translate-y-0' 
            : 'opacity-0 translate-y-8'
        }`}>
          Empower Your Financial Future with AI
        </h1>

        {/* Sub-headline */}
        <p className={`text-xl md:text-2xl text-slate-300 mb-12 leading-relaxed max-w-3xl mx-auto transition-all duration-1000 delay-300 transform ${
          isVisible 
            ? 'opacity-100 translate-y-0' 
            : 'opacity-0 translate-y-8'
        }`}>
          Go beyond basic data. Get personalized stock analysis or build a complete investment plan powered by cutting-edge AI.
        </p>

        {/* Action Buttons */}
        <div className={`flex flex-col sm:flex-row gap-6 justify-center items-center transition-all duration-1000 delay-600 transform ${
          isVisible 
            ? 'opacity-100 translate-y-0' 
            : 'opacity-0 translate-y-8'
        }`}>
          
          {/* Primary Button - Analyze Stock */}
          <button
            onClick={onNavigateToStockAdvisor}
            className="group relative px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-blue-500/25 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-800"
          >
            <span className="relative z-10 flex items-center gap-3">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Analyze a Specific Stock
            </span>
            
            {/* Gradient overlay effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
          </button>

          {/* Secondary Button - Investment Plan */}
          <button
            onClick={onNavigateToInvestmentPlanner}
            className="group px-8 py-4 border-2 border-slate-400 hover:bg-slate-700 hover:border-slate-300 text-slate-300 hover:text-white font-semibold rounded-xl transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 focus:ring-offset-slate-800"
          >
            <span className="flex items-center gap-3">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              Build My Investment Plan
            </span>
          </button>
        </div>

        {/* Additional Features Showcase */}
        <div className={`mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-center transition-all duration-1000 delay-900 transform ${
          isVisible 
            ? 'opacity-100 translate-y-0' 
            : 'opacity-0 translate-y-8'
        }`}>
          
          {/* Feature 1 */}
          <div className="group">
            <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700/50 hover:border-slate-600 transition-all duration-300 hover:bg-slate-700/50">
              <div className="w-12 h-12 bg-blue-600/10 rounded-lg flex items-center justify-center mx-auto mb-4 group-hover:bg-blue-600/20 transition-colors duration-300">
                <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">AI-Powered Analysis</h3>
              <p className="text-slate-400 text-sm">Advanced algorithms analyze market trends and provide intelligent insights</p>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="group">
            <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700/50 hover:border-slate-600 transition-all duration-300 hover:bg-slate-700/50">
              <div className="w-12 h-12 bg-purple-600/10 rounded-lg flex items-center justify-center mx-auto mb-4 group-hover:bg-purple-600/20 transition-colors duration-300">
                <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Personalized Recommendations</h3>
              <p className="text-slate-400 text-sm">Tailored investment strategies based on your risk tolerance and goals</p>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="group">
            <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700/50 hover:border-slate-600 transition-all duration-300 hover:bg-slate-700/50">
              <div className="w-12 h-12 bg-green-600/10 rounded-lg flex items-center justify-center mx-auto mb-4 group-hover:bg-green-600/20 transition-colors duration-300">
                <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Real-Time Data</h3>
              <p className="text-slate-400 text-sm">Access up-to-date market information and technical indicators</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;