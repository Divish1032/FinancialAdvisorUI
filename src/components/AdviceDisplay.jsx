import React, { useState } from 'react';

const AdviceDisplay = ({ adviceResults }) => {
  const [hoveredMetric, setHoveredMetric] = useState(null);

  // Return nothing if no results
  if (!adviceResults || adviceResults.length === 0) {
    return null;
  }

  // Get badge styling based on recommendation
  const getBadgeStyles = (recommendation) => {
    const rec = recommendation.toLowerCase();
    if (rec === 'buy') {
      return 'bg-green-600/20 text-green-300 border border-green-600/30';
    } else if (rec === 'hold') {
      return 'bg-yellow-600/20 text-yellow-300 border border-yellow-600/30';
    } else if (rec === 'sell') {
      return 'bg-red-600/20 text-red-300 border border-red-600/30';
    } else {
      return 'bg-gray-600/20 text-gray-300 border border-gray-600/30';
    }
  };

  return (
    <div className="mt-8 space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Your Personalized Investment Recommendations</h2>
        <p className="text-gray-300">Based on your investment profile, here are our AI-powered stock recommendations:</p>
      </div>
      
      <div className="grid gap-6">
        {adviceResults.map((advice, index) => (
          <div key={index} className="bg-gray-800/80 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-6 shadow-xl">
            
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-white">{advice.stockSymbol}</h3>
                <p className="text-gray-300 text-lg">{advice.companyName}</p>
              </div>
              <div className="text-right">
                {/* Recommendation Badge */}
                <div className={`px-4 py-2 rounded-full text-sm font-bold uppercase tracking-wider ${getBadgeStyles(advice.recommendation)}`}>
                  {advice.recommendation}
                </div>
                {/* Confidence Score */}
                <p className="text-gray-400 text-sm mt-2">
                  Confidence: <span className="text-blue-400 font-semibold">{advice.confidenceScore}%</span>
                </p>
              </div>
            </div>

            {/* AI Analysis */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-blue-300 mb-3 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                Technical Analysis
              </h4>
              <p className="text-gray-200 leading-relaxed bg-gray-700/30 rounded-lg p-4 border-l-4 border-blue-500">
                {advice.technicalAnalysisSummary}
              </p>
            </div>

            {/* Key Metrics Table */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-purple-300 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Key Financial Metrics
              </h4>
              
              <div className="bg-gray-700/30 rounded-xl overflow-hidden border border-gray-600/50">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-600/50">
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-200 uppercase tracking-wider">
                        Metric
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-200 uppercase tracking-wider">
                        Value
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-600/50">
                    {Object.entries(advice.keyMetrics).map(([metricName, metricData], metricIndex) => (
                      <tr key={metricIndex} className="hover:bg-gray-600/30 transition-colors duration-200">
                        <td className="px-4 py-4">
                          <div className="flex items-center space-x-2">
                            <span className="text-white font-medium">{metricName}</span>
                            
                            {/* Info Icon with Tooltip */}
                            <div className="relative">
                              <button
                                onMouseEnter={() => setHoveredMetric(`${index}-${metricIndex}`)}
                                onMouseLeave={() => setHoveredMetric(null)}
                                className="text-blue-400 hover:text-blue-300 transition-colors duration-200"
                              >
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                                </svg>
                              </button>
                              
                              {/* Tooltip */}
                              {hoveredMetric === `${index}-${metricIndex}` && (
                                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg shadow-lg border border-gray-700 max-w-xs z-50">
                                  <div className="text-center">
                                    {metricData.definition}
                                  </div>
                                  {/* Arrow */}
                                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className="text-blue-400 text-lg font-mono font-semibold">
                            {metricData.value}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="border-t border-gray-600/50 pt-4">
              <div className="flex items-start space-x-2">
                <svg className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <p className="text-gray-500 text-xs italic leading-relaxed">
                  {advice.disclaimer}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdviceDisplay;