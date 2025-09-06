import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import 'chartjs-adapter-date-fns';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale
);

const App = () => {
  const [stockSymbol, setStockSymbol] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userId, setUserId] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [stockData, setStockData] = useState(null);
  const [error, setError] = useState(null);
  const [technicalIndicators, setTechnicalIndicators] = useState(null);
  const [aiRecommendation, setAiRecommendation] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Initialize Firebase
  const app = initializeApp(window.__firebase_config);
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  useEffect(() => {
    const handleAuth = async () => {
      try {
        if (window.__initial_auth_token) {
          await signInWithCustomToken(auth, window.__initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error('Authentication failed:', error);
        setAuthLoading(false);
      }
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUserId(user.uid);
        setAuthLoading(false);
        // Firestore logic for watchlist will be added here later
      }
    });

    handleAuth();

    return () => unsubscribe();
  }, []);

  // Technical Indicators Calculation Functions
  const calculateSMA = (data, period) => {
    if (data.length < period) return null;
    
    const result = [];
    for (let i = period - 1; i < data.length; i++) {
      const sum = data.slice(i - period + 1, i + 1).reduce((acc, item) => acc + item.close, 0);
      result.push({
        timestamp: data[i].timestamp,
        value: sum / period
      });
    }
    return result;
  };

  const calculateRSI = (data, period = 14) => {
    if (data.length < period + 1) return null;
    
    const gains = [];
    const losses = [];
    
    for (let i = 1; i < data.length; i++) {
      const change = data[i].close - data[i - 1].close;
      gains.push(change > 0 ? change : 0);
      losses.push(change < 0 ? Math.abs(change) : 0);
    }
    
    const result = [];
    for (let i = period - 1; i < gains.length; i++) {
      const avgGain = gains.slice(i - period + 1, i + 1).reduce((acc, val) => acc + val, 0) / period;
      const avgLoss = losses.slice(i - period + 1, i + 1).reduce((acc, val) => acc + val, 0) / period;
      
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      const rsi = 100 - (100 / (1 + rs));
      
      result.push({
        timestamp: data[i + 1].timestamp,
        value: rsi
      });
    }
    return result;
  };

  const calculateMACD = (data, fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) => {
    if (data.length < slowPeriod) return null;
    
    const fastEMA = calculateEMA(data, fastPeriod);
    const slowEMA = calculateEMA(data, slowPeriod);
    
    if (!fastEMA || !slowEMA) return null;
    
    const macdLine = [];
    const minLength = Math.min(fastEMA.length, slowEMA.length);
    
    for (let i = 0; i < minLength; i++) {
      macdLine.push({
        timestamp: fastEMA[i].timestamp,
        value: fastEMA[i].value - slowEMA[i].value
      });
    }
    
    const signalLine = calculateEMA(macdLine, signalPeriod);
    if (!signalLine) return null;
    
    const histogram = [];
    for (let i = 0; i < signalLine.length; i++) {
      const macdValue = macdLine[macdLine.length - signalLine.length + i].value;
      histogram.push({
        timestamp: signalLine[i].timestamp,
        value: macdValue - signalLine[i].value
      });
    }
    
    return {
      macdLine: macdLine.slice(-signalLine.length),
      signalLine,
      histogram
    };
  };

  const calculateEMA = (data, period) => {
    if (data.length < period) return null;
    
    const multiplier = 2 / (period + 1);
    const result = [];
    
    // First EMA value is SMA
    let ema = data.slice(0, period).reduce((acc, item) => {
      return acc + (item.close || item.value);
    }, 0) / period;
    
    result.push({
      timestamp: data[period - 1].timestamp,
      value: ema
    });
    
    // Calculate subsequent EMA values
    for (let i = period; i < data.length; i++) {
      const currentValue = data[i].close || data[i].value;
      ema = (currentValue * multiplier) + (ema * (1 - multiplier));
      result.push({
        timestamp: data[i].timestamp,
        value: ema
      });
    }
    
    return result;
  };

  // AI Recommendation Function using Gemini API
  const getAIRecommendation = async (stockSymbol, indicators, latestPrice) => {
    try {
      const prompt = `You are a seasoned financial analyst with decades of experience in stock market analysis. Please analyze the following technical data for ${stockSymbol} and provide a comprehensive recommendation.

CURRENT STOCK DATA:
- Stock Symbol: ${stockSymbol}
- Latest Price: $${latestPrice}
- 50-day SMA: $${indicators.sma50?.[indicators.sma50.length - 1]?.value.toFixed(2) || 'N/A'}
- 200-day SMA: $${indicators.sma200?.[indicators.sma200.length - 1]?.value.toFixed(2) || 'N/A'}
- 14-day RSI: ${indicators.rsi?.[indicators.rsi.length - 1]?.value.toFixed(2) || 'N/A'}
- MACD Line: ${indicators.macd?.macdLine[indicators.macd.macdLine.length - 1]?.value.toFixed(4) || 'N/A'}
- MACD Signal: ${indicators.macd?.signalLine[indicators.macd.signalLine.length - 1]?.value.toFixed(4) || 'N/A'}
- MACD Histogram: ${indicators.macd?.histogram[indicators.macd.histogram.length - 1]?.value.toFixed(4) || 'N/A'}

Please provide:
1. A clear recommendation: BUY, SELL, or HOLD
2. Detailed explanation based on the technical indicators
3. Suggested entry price range
4. Recommended holding duration (short-term or long-term)
5. Risk assessment and position sizing advice

Format your response in a professional, concise manner suitable for investment decision-making.`;

      // NOTE: Replace with your actual Gemini API key and endpoint
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=YOUR_GEMINI_API_KEY', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }]
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Unable to generate recommendation';
    } catch (error) {
      console.error('AI Recommendation Error:', error);
      return `Error generating AI recommendation: ${error.message}. Please replace YOUR_GEMINI_API_KEY with your actual Gemini API key.`;
    }
  };

  // NOTE: Replace with real API endpoint and add your API key
  const fetchStockData = async (symbol) => {
    try {
      const response = await fetch(`https://api.example.com/data?symbol=${symbol}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Expected data structure with OHLC, volume, and timestamp
      // Replace this mock data with actual API response parsing
      // Extended mock data for better technical indicator calculations
      const mockData = [];
      const basePrice = 150;
      const now = new Date();
      
      // Generate 60 days of mock data for better indicator calculations
      for (let i = 59; i >= 0; i--) {
        const date = new Date(now.getTime() - (i * 86400000));
        const randomFactor = (Math.random() - 0.5) * 0.1;
        const price = basePrice * (1 + randomFactor + (Math.sin(i / 10) * 0.05));
        
        mockData.push({
          timestamp: date.toISOString(),
          open: price * (1 + (Math.random() - 0.5) * 0.02),
          high: price * (1 + Math.random() * 0.03),
          low: price * (1 - Math.random() * 0.03),
          close: price,
          volume: Math.floor(1000000 + Math.random() * 500000)
        });
      }
      
      return {
        symbol: symbol,
        data: mockData
      };
    } catch (err) {
      throw new Error(`Failed to fetch stock data: ${err.message}`);
    }
  };

  const handleAnalysis = async () => {
    if (!stockSymbol.trim()) return;
    
    setIsLoading(true);
    setError(null);
    setStockData(null);
    
    try {
      const data = await fetchStockData(stockSymbol);
      setStockData(data);
      
      // Calculate technical indicators
      const sma50 = calculateSMA(data.data, 50);
      const sma200 = calculateSMA(data.data, 200);
      const rsi = calculateRSI(data.data, 14);
      const macd = calculateMACD(data.data);
      
      setTechnicalIndicators({
        sma50,
        sma200,
        rsi,
        macd
      });
      
      // Get AI recommendation
      setAiLoading(true);
      const latestPrice = data.data[data.data.length - 1].close;
      const recommendation = await getAIRecommendation(stockSymbol, {
        sma50,
        sma200,
        rsi,
        macd
      }, latestPrice);
      setAiRecommendation(recommendation);
      setAiLoading(false);
    } catch (err) {
      setError(err.message);
      setAiLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleAnalysis();
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-300">Authenticating...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-blue-900 text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent">
              Stock Advisor
            </h1>
            <p className="text-gray-300 text-lg">
              Personal Financial Advisor for Stock Market Technical Analysis
            </p>
            {userId && (
              <p className="text-gray-400 text-sm mt-2">
                User ID: {userId}
              </p>
            )}
          </div>

          {/* Search Section */}
          <div className="bg-gray-800/80 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8 shadow-2xl mb-8">
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="flex-1 w-full">
                <input
                  type="text"
                  value={stockSymbol}
                  onChange={(e) => setStockSymbol(e.target.value.toUpperCase())}
                  onKeyPress={handleKeyPress}
                  placeholder="Enter stock symbol (e.g., AAPL, TSLA, GOOGL)"
                  className="w-full px-6 py-4 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>
              <button
                onClick={handleAnalysis}
                disabled={!stockSymbol.trim() || isLoading}
                className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all duration-200 transform hover:scale-105 disabled:hover:scale-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-800"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Analyzing...
                  </div>
                ) : (
                  'Get Analysis'
                )}
              </button>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="bg-red-900/50 backdrop-blur-sm border border-red-600/50 rounded-2xl p-6 mb-8 shadow-xl">
              <div className="flex items-center gap-3">
                <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <div>
                  <h3 className="text-red-300 font-semibold">Error Fetching Data</h3>
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Technical Indicators */}
          {technicalIndicators && (
            <div className="bg-gray-800/80 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8 shadow-2xl mb-8">
              <h3 className="text-xl font-semibold text-white mb-6">Technical Indicators for {stockData.symbol}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* SMA 50 */}
                <div className="bg-gray-700/80 backdrop-blur-sm border border-gray-600/30 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <h4 className="text-blue-400 font-semibold mb-2">SMA 50</h4>
                  <p className="text-white text-2xl font-mono">
                    ${technicalIndicators.sma50 ? technicalIndicators.sma50[technicalIndicators.sma50.length - 1]?.value.toFixed(2) : 'N/A'}
                  </p>
                  <p className="text-gray-400 text-sm mt-1">50-day Simple Moving Average</p>
                </div>
                
                {/* SMA 200 */}
                <div className="bg-gray-700/80 backdrop-blur-sm border border-gray-600/30 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <h4 className="text-purple-400 font-semibold mb-2">SMA 200</h4>
                  <p className="text-white text-2xl font-mono">
                    ${technicalIndicators.sma200 ? technicalIndicators.sma200[technicalIndicators.sma200.length - 1]?.value.toFixed(2) : 'N/A'}
                  </p>
                  <p className="text-gray-400 text-sm mt-1">200-day Simple Moving Average</p>
                </div>
                
                {/* RSI */}
                <div className="bg-gray-700/80 backdrop-blur-sm border border-gray-600/30 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <h4 className="text-yellow-400 font-semibold mb-2">RSI (14)</h4>
                  <p className="text-white text-2xl font-mono">
                    {technicalIndicators.rsi ? technicalIndicators.rsi[technicalIndicators.rsi.length - 1]?.value.toFixed(2) : 'N/A'}
                  </p>
                  <p className="text-gray-400 text-sm mt-1">
                    {technicalIndicators.rsi && technicalIndicators.rsi[technicalIndicators.rsi.length - 1]?.value > 70 ? 'Overbought' : 
                     technicalIndicators.rsi && technicalIndicators.rsi[technicalIndicators.rsi.length - 1]?.value < 30 ? 'Oversold' : 'Neutral'}
                  </p>
                </div>
                
                {/* MACD */}
                <div className="bg-gray-700/80 backdrop-blur-sm border border-gray-600/30 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <h4 className="text-green-400 font-semibold mb-2">MACD</h4>
                  <p className="text-white text-xl font-mono">
                    {technicalIndicators.macd ? technicalIndicators.macd.macdLine[technicalIndicators.macd.macdLine.length - 1]?.value.toFixed(4) : 'N/A'}
                  </p>
                  <p className="text-gray-300 text-sm">
                    Signal: {technicalIndicators.macd ? technicalIndicators.macd.signalLine[technicalIndicators.macd.signalLine.length - 1]?.value.toFixed(4) : 'N/A'}
                  </p>
                  <p className="text-gray-300 text-sm">
                    Histogram: {technicalIndicators.macd ? technicalIndicators.macd.histogram[technicalIndicators.macd.histogram.length - 1]?.value.toFixed(4) : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* AI Recommendation Section */}
          {(aiRecommendation || aiLoading) && (
            <div className="bg-gradient-to-r from-blue-900/80 to-purple-900/80 backdrop-blur-sm border border-blue-600/50 rounded-2xl p-8 shadow-2xl mb-8">
              <div className="flex items-center gap-3 mb-6">
                <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                <h3 className="text-2xl font-bold text-white">AI Financial Advisor Recommendation</h3>
              </div>
              
              {aiLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-blue-200 text-lg">AI Analyst is reviewing the data...</p>
                    <p className="text-blue-300 text-sm mt-2">Analyzing technical indicators and market conditions</p>
                  </div>
                </div>
              ) : (
                <div className="bg-black/40 backdrop-blur-sm border border-blue-400/20 rounded-xl p-6 shadow-inner">
                  <div className="text-gray-100 leading-relaxed whitespace-pre-line">
                    {aiRecommendation}
                  </div>
                  <div className="mt-4 pt-4 border-t border-blue-600">
                    <p className="text-blue-300 text-sm flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      This is AI-generated analysis. Always consult with a qualified financial advisor and do your own research before making investment decisions.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Stock Price Chart */}
          {stockData && technicalIndicators && (
            <div className="bg-gray-800/80 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8 shadow-2xl mb-8">
              <h3 className="text-xl font-semibold text-white mb-6">Price Chart with Moving Averages - {stockData.symbol}</h3>
              <div className="h-96 relative">
                <Line
                  data={{
                    labels: stockData.data.map(item => new Date(item.timestamp)),
                    datasets: [
                      {
                        label: `${stockData.symbol} Close Price`,
                        data: stockData.data.map(item => item.close),
                        borderColor: 'rgb(59, 130, 246)',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.1,
                        pointRadius: 1,
                        pointHoverRadius: 5,
                      },
                      {
                        label: '50-day SMA',
                        data: technicalIndicators.sma50 ? 
                          stockData.data.map((item, index) => {
                            const smaPoint = technicalIndicators.sma50.find(
                              sma => new Date(sma.timestamp).getTime() === new Date(item.timestamp).getTime()
                            );
                            return smaPoint ? smaPoint.value : null;
                          }) : [],
                        borderColor: 'rgb(34, 197, 94)',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.1,
                        pointRadius: 0,
                        pointHoverRadius: 4,
                        borderDash: [5, 5],
                      },
                      {
                        label: '200-day SMA',
                        data: technicalIndicators.sma200 ? 
                          stockData.data.map((item, index) => {
                            const smaPoint = technicalIndicators.sma200.find(
                              sma => new Date(sma.timestamp).getTime() === new Date(item.timestamp).getTime()
                            );
                            return smaPoint ? smaPoint.value : null;
                          }) : [],
                        borderColor: 'rgb(239, 68, 68)',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.1,
                        pointRadius: 0,
                        pointHoverRadius: 4,
                        borderDash: [10, 5],
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'top',
                        labels: {
                          color: 'rgb(156, 163, 175)',
                          font: {
                            size: 12,
                          },
                        },
                      },
                      title: {
                        display: false,
                      },
                      tooltip: {
                        mode: 'index',
                        intersect: false,
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        titleColor: 'rgb(243, 244, 246)',
                        bodyColor: 'rgb(209, 213, 219)',
                        borderColor: 'rgb(75, 85, 99)',
                        borderWidth: 1,
                        callbacks: {
                          label: function(context) {
                            const label = context.dataset.label || '';
                            const value = context.parsed.y;
                            return `${label}: $${value ? value.toFixed(2) : 'N/A'}`;
                          },
                          title: function(context) {
                            return new Date(context[0].parsed.x).toLocaleDateString('en-US', {
                              weekday: 'short',
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            });
                          },
                        },
                      },
                    },
                    interaction: {
                      mode: 'index',
                      intersect: false,
                    },
                    scales: {
                      x: {
                        type: 'time',
                        time: {
                          unit: 'day',
                          displayFormats: {
                            day: 'MMM dd'
                          }
                        },
                        grid: {
                          color: 'rgba(75, 85, 99, 0.3)',
                        },
                        ticks: {
                          color: 'rgb(156, 163, 175)',
                          maxTicksLimit: 10,
                        },
                      },
                      y: {
                        grid: {
                          color: 'rgba(75, 85, 99, 0.3)',
                        },
                        ticks: {
                          color: 'rgb(156, 163, 175)',
                          callback: function(value) {
                            return '$' + value.toFixed(2);
                          },
                        },
                      },
                    },
                  }}
                />
              </div>
              <div className="mt-4 text-sm text-gray-400">
                <p className="flex items-center gap-4 flex-wrap">
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-0.5 bg-blue-500"></div>
                    Close Price
                  </span>
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-0.5 bg-green-500 border-dashed"></div>
                    50-day SMA
                  </span>
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-0.5 bg-red-500 border-dashed"></div>
                    200-day SMA
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* Watchlist Placeholder */}
          {!stockData && !error && (
            <div className="bg-gray-800/60 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8 shadow-2xl mb-8">
              <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
                <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                Your Watchlist
              </h3>
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-gray-700/50 rounded-full mx-auto flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <p className="text-gray-400 mb-2">No stocks in your watchlist yet</p>
                <p className="text-gray-500 text-sm">Search for a stock above to get started with analysis</p>
              </div>
            </div>
          )}

          {/* Main Dashboard Content */}
          <div className="bg-gray-800/60 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8 shadow-2xl min-h-96 mb-8">
            <div className="text-center text-gray-400">
              {!stockData && !error && (
                <div className="mb-6">
                  <div className="w-24 h-24 bg-gray-700 rounded-full mx-auto flex items-center justify-center mb-4">
                    <svg className="w-12 h-12 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-300 mb-2">
                    Stock Analysis Dashboard
                  </h3>
                  <p className="text-gray-500">
                    Enter a stock symbol above to get detailed technical analysis and insights
                  </p>
                </div>
              )}
              
              {/* Dashboard Content */}
              {!technicalIndicators && (
                <div>
                  <div className="text-center mb-8">
                    <h3 className="text-2xl font-semibold text-gray-300 mb-4">
                      Advanced Stock Analysis Dashboard
                    </h3>
                    <p className="text-gray-500 max-w-2xl mx-auto">
                      Get comprehensive technical analysis powered by AI. Enter a stock symbol above to view detailed charts, technical indicators, and personalized investment recommendations.
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-gray-700/50 backdrop-blur-sm border border-gray-600/30 rounded-xl p-8 h-64 flex flex-col items-center justify-center hover:bg-gray-700/70 transition-all duration-300">
                      <svg className="w-16 h-16 text-blue-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      <h4 className="text-lg font-semibold text-white mb-2">Interactive Price Charts</h4>
                      <p className="text-gray-400 text-center text-sm">Real-time stock price visualization with moving averages and technical overlays</p>
                    </div>
                    
                    <div className="bg-gray-700/50 backdrop-blur-sm border border-gray-600/30 rounded-xl p-8 h-64 flex flex-col items-center justify-center hover:bg-gray-700/70 transition-all duration-300">
                      <svg className="w-16 h-16 text-purple-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      <h4 className="text-lg font-semibold text-white mb-2">AI-Powered Recommendations</h4>
                      <p className="text-gray-400 text-center text-sm">Smart investment advice based on comprehensive technical analysis and market data</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Important Disclaimer */}
          <div className="bg-red-900/20 backdrop-blur-sm border-2 border-red-500/50 rounded-2xl p-8 shadow-2xl">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                <svg className="w-8 h-8 text-red-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-red-300 mb-4">IMPORTANT DISCLAIMER</h3>
                <div className="text-red-100 space-y-3 leading-relaxed">
                  <p className="font-semibold">
                    The information, analysis, and recommendations provided by this Stock Advisor application are for informational and educational purposes only and do not constitute financial advice.
                  </p>
                  <p>
                    <strong>This is not investment advice.</strong> All stock market investments carry inherent risks, including the potential loss of principal. Past performance does not guarantee future results. The AI-generated recommendations are based on technical analysis algorithms and should not be considered as personalized investment advice.
                  </p>
                  <p>
                    <strong>Always consult with a qualified financial advisor</strong> before making any investment decisions. Consider your individual financial situation, risk tolerance, and investment objectives. Do your own research and due diligence before investing in any security.
                  </p>
                  <p className="text-sm font-medium bg-red-800/50 rounded-lg p-3 border border-red-600/30">
                    By using this application, you acknowledge that you understand these risks and that any investment decisions are made at your own discretion and responsibility.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;