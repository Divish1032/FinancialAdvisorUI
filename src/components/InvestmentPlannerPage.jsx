import React, { useState } from 'react';
import { GEMINI_API } from '../config/constants.js';
import AdviceDisplay from './AdviceDisplay.jsx';

const InvestmentPlannerPage = () => {
  // State management for all form inputs
  const [formData, setFormData] = useState({
    investmentAmount: '',
    duration: '',
    targetAmount: '',
    riskTolerance: 50,
    preferredMarkets: [],
    sectorPreferences: []
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // State management for API response
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [adviceResults, setAdviceResults] = useState(null);

  // Investment duration options
  const durationOptions = [
    { value: 'short', label: 'Short-term (1-2 years)' },
    { value: 'medium', label: 'Medium-term (3-5 years)' },
    { value: 'long', label: 'Long-term (5+ years)' }
  ];

  // Stock market options
  const marketOptions = [
    { value: 'usa', label: 'USA (NYSE, NASDAQ)' },
    { value: 'india', label: 'India (NSE, BSE)' },
    { value: 'global', label: 'Global' }
  ];

  // Sector options
  const sectorOptions = [
    { value: 'technology', label: 'Technology' },
    { value: 'healthcare', label: 'Healthcare' },
    { value: 'finance', label: 'Finance' },
    { value: 'energy', label: 'Energy' },
    { value: 'consumer', label: 'Consumer Goods' }
  ];

  // Handle input changes
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle market selection (multi-select)
  const handleMarketSelect = (marketValue) => {
    setFormData(prev => {
      const isSelected = prev.preferredMarkets.includes(marketValue);
      const updatedMarkets = isSelected
        ? prev.preferredMarkets.filter(m => m !== marketValue)
        : [...prev.preferredMarkets, marketValue];
      
      return {
        ...prev,
        preferredMarkets: updatedMarkets
      };
    });
  };

  // Handle sector selection (multi-select)
  const handleSectorSelect = (sectorValue) => {
    setFormData(prev => {
      const isSelected = prev.sectorPreferences.includes(sectorValue);
      const updatedSectors = isSelected
        ? prev.sectorPreferences.filter(s => s !== sectorValue)
        : [...prev.sectorPreferences, sectorValue];
      
      return {
        ...prev,
        sectorPreferences: updatedSectors
      };
    });
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      await getInvestmentAdvice();
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Form validation
  const isFormValid = () => {
    return (
      formData.investmentAmount &&
      formData.duration &&
      formData.targetAmount &&
      formData.preferredMarkets.length > 0
    );
  };

  // Get risk level text
  const getRiskLevelText = () => {
    if (formData.riskTolerance <= 30) return 'Low';
    if (formData.riskTolerance <= 70) return 'Medium';
    return 'High';
  };

  // Reset to initial state (Start Over functionality)
  const handleStartOver = () => {
    setAdviceResults(null);
    setError(null);
    setFormData({
      investmentAmount: '',
      duration: '',
      targetAmount: '',
      riskTolerance: 50,
      preferredMarkets: [],
      sectorPreferences: []
    });
  };

  // Get Investment Advice from Gemini AI
  const getInvestmentAdvice = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Get user-friendly labels for the prompt
      const investmentAmount = formData.investmentAmount;
      const duration = durationOptions.find(d => d.value === formData.duration)?.label || formData.duration;
      const targetAmount = formData.targetAmount;
      const riskTolerance = getRiskLevelText();
      const markets = formData.preferredMarkets.map(market => 
        marketOptions.find(m => m.value === market)?.label || market
      );
      const sectors = formData.sectorPreferences.map(sector => 
        sectorOptions.find(s => s.value === sector)?.label || sector
      );

      // Construct the Gemini API Prompt
      const apiPrompt = `
You are an expert Financial Analyst AI specializing in technical analysis of stocks. Your task is to provide personalized investment recommendations based on the user's financial profile.

Analyze the following user profile:
- Investment Amount: ${investmentAmount}
- Investment Horizon: ${duration}
- Target Amount: ${targetAmount}
- Risk Tolerance: ${riskTolerance}
- Preferred Markets: ${markets.join(', ')}
- Preferred Sectors: ${sectors.join(', ') || 'Any'}

Based on this profile, provide 3 to 5 stock recommendations that align with the user's goals. For each recommendation, perform a technical analysis using current market data.

Your response MUST be a single, valid JSON object and nothing else. Do not include any explanatory text, introductions, or markdown formatting like \`\`\`json. The root of the object must be a key named "recommendations", which is an array of objects.

Each object in the "recommendations" array MUST have the following structure and keys:
{
  "stockSymbol": "string",
  "companyName": "string",
  "recommendation": "string",
  "confidenceScore": number,
  "technicalAnalysisSummary": "string",
  "keyMetrics": {
    "P/E Ratio": { "value": "string or number", "definition": "A simple one-sentence definition." },
    "RSI (14)": { "value": "string or number", "definition": "A simple one-sentence definition." },
    "MACD": { "value": "string", "definition": "A simple one-sentence definition." }
  },
  "disclaimer": "string"
}
`;

      // Call Gemini API
      const apiUrl = `${GEMINI_API.BASE_URL}/${GEMINI_API.MODEL}:${GEMINI_API.ENDPOINT}?key=${GEMINI_API.API_KEY}`;
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: apiPrompt
            }]
          }]
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!responseText) {
        throw new Error('No response received from Gemini API');
      }

      // Parse JSON response
      const parsedResponse = JSON.parse(responseText);
      
      if (!parsedResponse.recommendations || !Array.isArray(parsedResponse.recommendations)) {
        throw new Error('Invalid response format: recommendations array not found');
      }

      // Store results in state
      setAdviceResults(parsedResponse.recommendations);
      
    } catch (err) {
      console.error('Investment advice error:', err);
      
      // Handle specific API key errors
      if (GEMINI_API.API_KEY.includes('your-gemini-api-key')) {
        setError('Gemini API key not configured. Please add your API key to the environment variables.');
      } else if (err.message.includes('JSON')) {
        setError('Unable to process AI response. Please try again.');
      } else {
        setError(`Failed to get investment advice: ${err.message}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-blue-900 text-white py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent">
              Investment Planner
            </h1>
            <p className="text-gray-300 text-lg">
              Get personalized stock investment advice based on your goals
            </p>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="bg-gray-800/80 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-12 shadow-2xl">
              <div className="flex flex-col items-center justify-center space-y-6">
                <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                <div className="text-center">
                  <h3 className="text-xl font-semibold text-white mb-2">Analyzing Your Investment Profile</h3>
                  <p className="text-gray-300">Our AI is generating personalized recommendations...</p>
                </div>
              </div>
            </div>
          )}

          {/* Error State */}
          {error && !isLoading && (
            <div className="bg-red-900/20 backdrop-blur-sm border border-red-600/30 rounded-xl p-6 mb-8">
              <div className="flex items-start space-x-3">
                <svg className="w-6 h-6 text-red-400 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <div>
                  <h3 className="text-red-300 font-semibold mb-2">Error</h3>
                  <p className="text-red-200 text-sm leading-relaxed">{error}</p>
                </div>
              </div>
              <div className="mt-4">
                <button
                  onClick={handleStartOver}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-all duration-200"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {/* Results State - Hide form and show results */}
          {adviceResults && adviceResults.length > 0 && !isLoading && (
            <div>
              <AdviceDisplay adviceResults={adviceResults} />
              
              {/* Start Over Button */}
              <div className="text-center mt-8">
                <button
                  onClick={handleStartOver}
                  className="px-8 py-4 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold rounded-xl transition-all duration-200 transform hover:scale-105 shadow-lg"
                >
                  Start Over
                </button>
              </div>
            </div>
          )}

          {/* Initial State - Show Form */}
          {!isLoading && !adviceResults && (
            <div className="bg-gray-800/80 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8 shadow-2xl">
              <form onSubmit={handleSubmit} className="space-y-8">
              {/* Investment Amount */}
              <div>
                <label className="block text-lg font-semibold text-white mb-3">
                  How much do you want to invest?
                </label>
                <input
                  type="number"
                  value={formData.investmentAmount}
                  onChange={(e) => handleInputChange('investmentAmount', e.target.value)}
                  placeholder="10,000"
                  className="w-full px-4 py-4 bg-gray-700 border border-gray-600 rounded-xl text-white text-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Investment Duration */}
              <div>
                <label className="block text-lg font-semibold text-white mb-3">
                  How long do you plan to invest?
                </label>
                <select
                  value={formData.duration}
                  onChange={(e) => handleInputChange('duration', e.target.value)}
                  className="w-full px-4 py-4 bg-gray-700 border border-gray-600 rounded-xl text-white text-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select investment duration</option>
                  {durationOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Target Amount */}
              <div>
                <label className="block text-lg font-semibold text-white mb-3">
                  What is your financial goal?
                </label>
                <input
                  type="number"
                  value={formData.targetAmount}
                  onChange={(e) => handleInputChange('targetAmount', e.target.value)}
                  placeholder="15,000"
                  className="w-full px-4 py-4 bg-gray-700 border border-gray-600 rounded-xl text-white text-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Risk Tolerance Slider */}
              <div>
                <label className="block text-lg font-semibold text-white mb-4">
                  What is your risk tolerance? <span className="text-blue-400">({getRiskLevelText()})</span>
                </label>
                <div className="space-y-4">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={formData.riskTolerance}
                    onChange={(e) => handleInputChange('riskTolerance', parseInt(e.target.value))}
                    className="w-full h-3 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                  />
                  <div className="flex justify-between text-sm text-gray-400">
                    <span>Low</span>
                    <span>Medium</span>
                    <span>High</span>
                  </div>
                </div>
              </div>

              {/* Preferred Stock Markets */}
              <div>
                <label className="block text-lg font-semibold text-white mb-4">
                  Which stock markets are you interested in?
                </label>
                <div className="space-y-3">
                  {marketOptions.map((market) => (
                    <label key={market.value} className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.preferredMarkets.includes(market.value)}
                        onChange={() => handleMarketSelect(market.value)}
                        className="w-5 h-5 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500 focus:ring-2"
                      />
                      <span className="text-white font-medium">{market.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Sector Preferences */}
              <div>
                <label className="block text-lg font-semibold text-white mb-4">
                  Any preferred sectors? <span className="text-gray-400 text-sm">(Optional)</span>
                </label>
                <div className="space-y-3">
                  {sectorOptions.map((sector) => (
                    <label key={sector.value} className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.sectorPreferences.includes(sector.value)}
                        onChange={() => handleSectorSelect(sector.value)}
                        className="w-5 h-5 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500 focus:ring-2"
                      />
                      <span className="text-white font-medium">{sector.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-6 border-t border-gray-700">
                <button
                  type="submit"
                  disabled={!isFormValid() || isSubmitting || isLoading}
                  className={`w-full py-4 px-6 rounded-xl font-semibold text-lg transition-all duration-200 ${
                    !isFormValid() || isSubmitting || isLoading
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white transform hover:scale-105'
                  }`}
                >
                  {(isSubmitting || isLoading) ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Getting Advice...</span>
                    </div>
                  ) : (
                    'Get Advice'
                  )}
                </button>
              </div>
              </form>
            </div>
          )}

          {/* Disclaimer */}
          <div className="mt-8 p-6 bg-yellow-900/20 border border-yellow-600/30 rounded-xl">
            <div className="flex items-start space-x-3">
              <svg className="w-6 h-6 text-yellow-400 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <div>
                <h3 className="text-yellow-300 font-semibold mb-2">Investment Disclaimer</h3>
                <p className="text-yellow-200 text-sm leading-relaxed">
                  This investment planner provides educational guidance based on your inputs. Past performance does not guarantee future results. 
                  All investments carry risk and may result in loss. Please consult with a qualified financial advisor before making investment decisions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Custom CSS for slider */}
      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          box-shadow: 0 2px 6px rgba(59, 130, 246, 0.4);
        }

        .slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          border: none;
          box-shadow: 0 2px 6px rgba(59, 130, 246, 0.4);
        }
      `}</style>
    </div>
  );
};

export default InvestmentPlannerPage;