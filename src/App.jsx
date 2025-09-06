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
import {
  TECHNICAL_INDICATORS,
  MOCK_DATA,
  UI_CONFIG,
  APP_CONFIG,
  STOCK_API,
  GEMINI_API,
  AI_PROMPTS,
  DISCLAIMER
} from './config/constants.js';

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
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [searchTimeout, setSearchTimeout] = useState(null);

  // Initialize Firebase with error handling
  let app, auth, firestore;
  try {
    app = initializeApp(window.__firebase_config);
    auth = getAuth(app);
    firestore = getFirestore(app);
  } catch (error) {
    console.warn('Firebase initialization failed:', error.message);
    console.warn('The app will continue with limited functionality.');
  }

  useEffect(() => {
    const handleAuth = async () => {
      if (!auth) {
        // Skip authentication if Firebase not initialized
        setAuthLoading(false);
        setUserId('demo-user');
        return;
      }

      try {
        if (window.__initial_auth_token) {
          await signInWithCustomToken(auth, window.__initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.warn('Authentication failed:', error.message);
        console.warn('Continuing in demo mode...');
        setAuthLoading(false);
        setUserId('demo-user');
      }
    };

    let unsubscribe = () => {};
    
    if (auth) {
      unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          setUserId(user.uid);
          setAuthLoading(false);
          // Firestore logic for watchlist will be added here later
        }
      });
    }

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

  const calculateRSI = (data, period = TECHNICAL_INDICATORS.RSI.PERIOD) => {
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

  const calculateMACD = (data, fastPeriod = TECHNICAL_INDICATORS.MACD.FAST_PERIOD, slowPeriod = TECHNICAL_INDICATORS.MACD.SLOW_PERIOD, signalPeriod = TECHNICAL_INDICATORS.MACD.SIGNAL_PERIOD) => {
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
      const prompt = AI_PROMPTS.FINANCIAL_ANALYSIS(stockSymbol, latestPrice, indicators);

      const apiUrl = `${GEMINI_API.BASE_URL}/${GEMINI_API.MODEL}:${GEMINI_API.ENDPOINT}?key=${GEMINI_API.API_KEY}`;
      
      const response = await fetch(apiUrl, {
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
        throw new Error(`${APP_CONFIG.ERRORS.AI_RECOMMENDATION_FAILED}: ${response.status}`);
      }

      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || APP_CONFIG.ERRORS.AI_RECOMMENDATION_FAILED;
    } catch (error) {
      console.error('AI Recommendation Error:', error);
      if (GEMINI_API.API_KEY.includes('your-gemini-api-key')) {
        return `${APP_CONFIG.ERRORS.API_KEY_MISSING} Please add your Gemini API key to the environment variables.`;
      }
      return `${APP_CONFIG.ERRORS.AI_RECOMMENDATION_FAILED}: ${error.message}`;
    }
  };

  // Stock Data Fetching Function - AlphaVantage Integration
  const fetchStockData = async (symbol) => {
    try {
      // Use demo/mock data if API key is not configured
      if (STOCK_API.API_KEY === 'demo') {
        console.warn(
          "Using demo data. Configure VITE_STOCK_API_KEY for real data."
        );
        return generateMockData(symbol);
      }

      // Build AlphaVantage API URL for historical daily data (FREE)
      const params = new URLSearchParams({
        ...STOCK_API.PARAMETERS.TIME_SERIES_DAILY,
        symbol: symbol.toUpperCase(),
        apikey: STOCK_API.API_KEY
      });
      const apiUrl = `${STOCK_API.BASE_URL}?${params}`;
      
      console.log('Fetching from AlphaVantage:', apiUrl);
      
      const response = await fetch(apiUrl);
      if (!response.ok) {
        throw new Error(`AlphaVantage API error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Check for API error messages
      if (data['Error Message']) {
        throw new Error(`AlphaVantage: ${data['Error Message']}`);
      }
      if (data['Information']) {
        throw new Error(`AlphaVantage: ${data['Information']}`);
      }
      if (data['Note']) {
        throw new Error(`AlphaVantage rate limit: ${data['Note']}`);
      }
      
      // Parse AlphaVantage time series data
      const timeSeriesKey = STOCK_API.RESPONSE_KEYS.TIME_SERIES_DAILY;
      const timeSeries = data[timeSeriesKey];
      
      if (!timeSeries) {
        console.error('AlphaVantage response:', data);
        throw new Error('No time series data found in AlphaVantage response');
      }
      
      // Convert AlphaVantage format to our expected format
      const formattedData = Object.entries(timeSeries)
        .map(([date, values]) => ({
          timestamp: new Date(date).toISOString(),
          open: parseFloat(values['1. open']),
          high: parseFloat(values['2. high']),
          low: parseFloat(values['3. low']),
          close: parseFloat(values['4. close']),
          volume: parseInt(values['5. volume'])
        }))
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)); // Sort chronologically
      
      return {
        symbol: symbol.toUpperCase(),
        data: formattedData,
        source: 'AlphaVantage'
      };
      
    } catch (err) {
      console.error('fetchStockData error:', err);
      
      // Fallback to mock data on error
      if (err.message.includes('rate limit') || err.message.includes('API calls per minute')) {
        console.warn('Rate limited by AlphaVantage, falling back to mock data');
        return generateMockData(symbol);
      }
      
      throw new Error(`${APP_CONFIG.ERRORS.STOCK_DATA_FETCH_FAILED}: ${err.message}`);
    }
  };

  // Helper function to generate mock data (fallback)
  const generateMockData = (symbol) => {
    const mockData = [];
    const { BASE_PRICE, DAYS_COUNT, MIN_VOLUME, MAX_VOLUME_ADDITION, PRICE_VARIATION, SINE_AMPLITUDE } = MOCK_DATA;
    const now = new Date();
    
    for (let i = DAYS_COUNT - 1; i >= 0; i--) {
      const date = new Date(now.getTime() - (i * 86400000));
      const randomFactor = (Math.random() - 0.5) * PRICE_VARIATION;
      const price = BASE_PRICE * (1 + randomFactor + (Math.sin(i / 10) * SINE_AMPLITUDE));
      
      mockData.push({
        timestamp: date.toISOString(),
        open: price * (1 + (Math.random() - 0.5) * 0.02),
        high: price * (1 + Math.random() * 0.03),
        low: price * (1 - Math.random() * 0.03),
        close: price,
        volume: Math.floor(MIN_VOLUME + Math.random() * MAX_VOLUME_ADDITION)
      });
    }
    
    return {
      symbol: symbol.toUpperCase(),
      data: mockData,
      source: 'Mock Data'
    };
  };

  // Symbol Search Function for Autocomplete using AlphaVantage SYMBOL_SEARCH
  const searchSymbols = async (keywords) => {
    try {
      if (!keywords || keywords.length < 2) {
        setSuggestions([]);
        setShowSuggestions(false);
        return;
      }

      // Use demo suggestions if API key is not configured
      if (STOCK_API.API_KEY === 'demo') {
        const mockSuggestions = [
          { symbol: 'AAPL', name: 'Apple Inc.', type: 'Equity', region: 'United States', currency: 'USD' },
          { symbol: 'GOOGL', name: 'Alphabet Inc.', type: 'Equity', region: 'United States', currency: 'USD' },
          { symbol: 'MSFT', name: 'Microsoft Corporation', type: 'Equity', region: 'United States', currency: 'USD' },
          { symbol: 'TSLA', name: 'Tesla Inc.', type: 'Equity', region: 'United States', currency: 'USD' },
          { symbol: 'AMZN', name: 'Amazon.com Inc.', type: 'Equity', region: 'United States', currency: 'USD' }
        ].filter(stock => 
          stock.symbol.toLowerCase().includes(keywords.toLowerCase()) || 
          stock.name.toLowerCase().includes(keywords.toLowerCase())
        );
        setSuggestions(mockSuggestions.slice(0, 5));
        setShowSuggestions(mockSuggestions.length > 0);
        return;
      }

      // Build AlphaVantage SYMBOL_SEARCH API URL
      const params = new URLSearchParams({
        ...STOCK_API.PARAMETERS.SYMBOL_SEARCH,
        keywords: keywords,
        apikey: STOCK_API.API_KEY
      });
      const apiUrl = `${STOCK_API.BASE_URL}?${params}`;
      
      const response = await fetch(apiUrl);
      if (!response.ok) {
        throw new Error(`Symbol search API error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Check for API error messages
      if (data['Error Message'] || data['Information'] || data['Note']) {
        console.warn('Symbol search API error or rate limit, using mock data');
        const mockSuggestions = [
          { symbol: 'AAPL', name: 'Apple Inc.', type: 'Equity', region: 'United States', currency: 'USD' },
          { symbol: 'GOOGL', name: 'Alphabet Inc.', type: 'Equity', region: 'United States', currency: 'USD' },
          { symbol: 'MSFT', name: 'Microsoft Corporation', type: 'Equity', region: 'United States', currency: 'USD' }
        ];
        setSuggestions(mockSuggestions);
        setShowSuggestions(true);
        return;
      }
      
      // Parse AlphaVantage symbol search data
      const matches = data[STOCK_API.RESPONSE_KEYS.SYMBOL_SEARCH] || [];
      const formattedSuggestions = matches.slice(0, 5).map(match => ({
        symbol: match['1. symbol'],
        name: match['2. name'],
        type: match['3. type'],
        region: match['4. region'],
        currency: match['8. currency']
      }));
      
      setSuggestions(formattedSuggestions);
      setShowSuggestions(formattedSuggestions.length > 0);
      
    } catch (err) {
      console.error('Symbol search error:', err);
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // Fetch current/real-time stock quote from AlphaVantage
  const fetchCurrentQuote = async (symbol) => {
    try {
      if (STOCK_API.API_KEY === 'demo') {
        // Return mock current price for demo
        const mockData = generateMockData(symbol);
        const latestData = mockData.data[mockData.data.length - 1];
        return {
          symbol: symbol.toUpperCase(),
          price: latestData.close,
          change: (latestData.close - latestData.open).toFixed(2),
          changePercent: (((latestData.close - latestData.open) / latestData.open) * 100).toFixed(2),
          volume: latestData.volume,
          source: 'Mock Data'
        };
      }

      const params = new URLSearchParams({
        ...STOCK_API.PARAMETERS.GLOBAL_QUOTE,
        symbol: symbol.toUpperCase(),
        apikey: STOCK_API.API_KEY
      });
      const apiUrl = `${STOCK_API.BASE_URL}?${params}`;
      
      const response = await fetch(apiUrl);
      if (!response.ok) {
        throw new Error(`AlphaVantage quote API error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data['Error Message'] || data['Information'] || data['Note']) {
        throw new Error('AlphaVantage quote API error or rate limit');
      }
      
      const quote = data[STOCK_API.RESPONSE_KEYS.GLOBAL_QUOTE];
      if (!quote) {
        throw new Error('No quote data found in AlphaVantage response');
      }
      
      return {
        symbol: quote['01. symbol'],
        price: parseFloat(quote['05. price']),
        change: parseFloat(quote['09. change']),
        changePercent: quote['10. change percent'].replace('%', ''),
        volume: parseInt(quote['06. volume']),
        lastTradingDay: quote['07. latest trading day'],
        source: 'AlphaVantage'
      };
      
    } catch (err) {
      console.error('fetchCurrentQuote error:', err);
      throw new Error(`Failed to fetch current quote: ${err.message}`);
    }
  };

  // Helper function to detect currency and format prices
  const getCurrencyInfo = (symbol) => {
    // Indian stock exchanges
    if (symbol.includes('.NS') || symbol.includes('.BO') || symbol.includes('.BSE')) {
      return { symbol: '₹', name: 'INR', isIndian: true };
    }
    // Default to USD
    return { symbol: '$', name: 'USD', isIndian: false };
  };

  const formatPrice = (price, stockSymbol) => {
    const currency = getCurrencyInfo(stockSymbol);
    if (currency.isIndian) {
      // Format Indian rupees with Indian numbering system (lakhs, crores)
      return `₹${parseFloat(price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    }
    return `${parseFloat(price).toFixed(2)}`;
  };

  // Helper function to convert basic markdown to JSX
  const parseMarkdown = (text) => {
    if (!text) return null;
    
    // Split text by lines to preserve structure
    const lines = text.split('\n');
    
    return lines.map((line, index) => {
      let formattedLine = line;
      
      // Convert **bold** to <strong>
      formattedLine = formattedLine.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      
      // Convert *italic* to <em>
      formattedLine = formattedLine.replace(/\*(.*?)\*/g, '<em>$1</em>');
      
      // Check if line starts with #, ##, ### for headers
      if (line.startsWith('### ')) {
        return <h4 key={index} className="text-lg font-semibold text-blue-300 mt-4 mb-2" dangerouslySetInnerHTML={{__html: formattedLine.replace('### ', '')}} />;
      } else if (line.startsWith('## ')) {
        return <h3 key={index} className="text-xl font-semibold text-blue-200 mt-4 mb-2" dangerouslySetInnerHTML={{__html: formattedLine.replace('## ', '')}} />;
      } else if (line.startsWith('# ')) {
        return <h2 key={index} className="text-2xl font-bold text-blue-100 mt-4 mb-3" dangerouslySetInnerHTML={{__html: formattedLine.replace('# ', '')}} />;
      } else if (line.startsWith('* ') || line.startsWith('- ')) {
        return <li key={index} className="text-gray-100 ml-4" dangerouslySetInnerHTML={{__html: formattedLine.replace(/^[*-] /, '')}} />;
      } else if (line.trim() === '') {
        return <br key={index} />;
      } else {
        return <p key={index} className="text-gray-100 mb-2" dangerouslySetInnerHTML={{__html: formattedLine}} />;
      }
    });
  };

  const handleAnalysis = async () => {
    if (!stockSymbol.trim()) return;
    
    setIsLoading(true);
    setError(null);
    setTechnicalIndicators(null);
    setAiRecommendation(null);
    
    try {
      const data = await fetchStockData(stockSymbol);
      setStockData(data);
      
      // Calculate technical indicators using constants
      const sma50 = calculateSMA(data.data, TECHNICAL_INDICATORS.SMA.SHORT_PERIOD);
      const sma200 = calculateSMA(data.data, TECHNICAL_INDICATORS.SMA.LONG_PERIOD);
      const rsi = calculateRSI(data.data, TECHNICAL_INDICATORS.RSI.PERIOD);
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

  // Handle input change with debounced search
  const handleInputChange = (e) => {
    const value = e.target.value.toUpperCase();
    setStockSymbol(value);
    setSelectedSuggestionIndex(-1);
    
    // Clear previous timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    // Debounce search - wait 300ms after user stops typing
    const newTimeout = setTimeout(() => {
      searchSymbols(value);
    }, 300);
    
    setSearchTimeout(newTimeout);
  };

  // Handle suggestion selection
  const handleSuggestionSelect = async (suggestion) => {
    setStockSymbol(suggestion.symbol);
    setShowSuggestions(false);
    setSuggestions([]);
    setSelectedSuggestionIndex(-1);
    
    // Automatically perform search after selection
    setIsLoading(true);
    setError(null);
    setTechnicalIndicators(null);
    setAiRecommendation(null);
    
    try {
      const data = await fetchStockData(suggestion.symbol);
      setStockData(data);
      
      // Calculate technical indicators using constants
      const sma50 = calculateSMA(data.data, TECHNICAL_INDICATORS.SMA.SHORT_PERIOD);
      const sma200 = calculateSMA(data.data, TECHNICAL_INDICATORS.SMA.LONG_PERIOD);
      const rsi = calculateRSI(data.data, TECHNICAL_INDICATORS.RSI.PERIOD);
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
      const recommendation = await getAIRecommendation(suggestion.symbol, {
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

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedSuggestionIndex(prev => 
        prev < suggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedSuggestionIndex(prev => prev > 0 ? prev - 1 : -1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedSuggestionIndex >= 0 && suggestions[selectedSuggestionIndex]) {
        handleSuggestionSelect(suggestions[selectedSuggestionIndex]);
      } else {
        handleAnalysis();
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setSelectedSuggestionIndex(-1);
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
              {APP_CONFIG.NAME}
            </h1>
            <p className="text-gray-300 text-lg">
              {APP_CONFIG.DESCRIPTION}
            </p>
            {userId && (
              <p className="text-gray-400 text-sm mt-2">
                User ID: {userId}
              </p>
            )}
          </div>

          {/* Search Section */}
          <div className="bg-gray-800/80 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8 shadow-2xl mb-8 relative z-10">
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="flex-1 w-full relative z-20">
                <input
                  type="text"
                  value={stockSymbol}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  onFocus={() => stockSymbol.length >= 2 && setShowSuggestions(suggestions.length > 0)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder="Enter stock symbol (e.g., AAPL, TSLA, GOOGL)"
                  className="w-full px-6 py-4 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  autoComplete="off"
                />
                
                {/* Autocomplete Dropdown */}
                {showSuggestions && suggestions.length > 0 && (
                  <div className="fixed top-auto left-auto right-auto mt-2 bg-gray-800 border border-gray-600 rounded-xl shadow-2xl z-[99999] max-h-60 overflow-y-auto" style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 99999
                  }}>
                    {suggestions.map((suggestion, index) => (
                      <div
                        key={`${suggestion.symbol}-${index}`}
                        onClick={() => handleSuggestionSelect(suggestion)}
                        className={`px-4 py-3 cursor-pointer transition-all duration-200 ${
                          index === selectedSuggestionIndex
                            ? 'bg-blue-600 text-white'
                            : 'hover:bg-gray-700 text-gray-200'
                        } ${index === 0 ? 'rounded-t-xl' : ''} ${
                          index === suggestions.length - 1 ? 'rounded-b-xl' : 'border-b border-gray-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-white">
                              {suggestion.symbol}
                            </div>
                            <div className="text-sm text-gray-400 truncate max-w-xs">
                              {suggestion.name}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs text-gray-500">
                              {suggestion.type}
                            </div>
                            <div className="text-xs text-gray-500">
                              {suggestion.region}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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
                    ${technicalIndicators.sma50 ? formatPrice(technicalIndicators.sma50[technicalIndicators.sma50.length - 1]?.value, stockData.symbol) : 'N/A'}
                  </p>
                  <p className="text-gray-400 text-sm mt-1">50-day Simple Moving Average</p>
                </div>
                
                {/* SMA 200 */}
                <div className="bg-gray-700/80 backdrop-blur-sm border border-gray-600/30 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <h4 className="text-purple-400 font-semibold mb-2">SMA 200</h4>
                  <p className="text-white text-2xl font-mono">
                    ${technicalIndicators.sma200 ? formatPrice(technicalIndicators.sma200[technicalIndicators.sma200.length - 1]?.value, stockData.symbol) : 'N/A'}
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
                    {technicalIndicators.rsi && technicalIndicators.rsi[technicalIndicators.rsi.length - 1]?.value > TECHNICAL_INDICATORS.RSI.OVERBOUGHT_THRESHOLD ? 'Overbought' : 
                     technicalIndicators.rsi && technicalIndicators.rsi[technicalIndicators.rsi.length - 1]?.value < TECHNICAL_INDICATORS.RSI.OVERSOLD_THRESHOLD ? 'Oversold' : 'Neutral'}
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
                  <div className="text-gray-100 leading-relaxed">
                    {parseMarkdown(aiRecommendation)}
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
          {stockData && (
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
                        borderColor: UI_CONFIG.CHART.COLORS.CLOSE_PRICE,
                        backgroundColor: UI_CONFIG.CHART.COLORS.CLOSE_PRICE_BG,
                        borderWidth: 2,
                        fill: true,
                        tension: 0.1,
                        pointRadius: 1,
                        pointHoverRadius: 5,
                      },
                      ...(technicalIndicators?.sma50 ? [{
                        label: '50-day SMA',
                        data: stockData.data.map((item) => {
                          const smaPoint = technicalIndicators.sma50.find(
                            sma => new Date(sma.timestamp).getTime() === new Date(item.timestamp).getTime()
                          );
                          return smaPoint ? smaPoint.value : null;
                        }),
                        borderColor: UI_CONFIG.CHART.COLORS.SMA_50,
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.1,
                        pointRadius: 0,
                        pointHoverRadius: 4,
                        borderDash: UI_CONFIG.CHART.DASH_PATTERNS.SMA_50,
                      }] : []),
                      ...(technicalIndicators?.sma200 ? [{
                        label: '200-day SMA',
                        data: stockData.data.map((item) => {
                          const smaPoint = technicalIndicators.sma200.find(
                            sma => new Date(sma.timestamp).getTime() === new Date(item.timestamp).getTime()
                          );
                          return smaPoint ? smaPoint.value : null;
                        }),
                        borderColor: UI_CONFIG.CHART.COLORS.SMA_200,
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.1,
                        pointRadius: 0,
                        pointHoverRadius: 4,
                        borderDash: UI_CONFIG.CHART.DASH_PATTERNS.SMA_200,
                      }] : []),
                    ]
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'top',
                        labels: {
                          color: UI_CONFIG.CHART.COLORS.TEXT,
                          font: {
                            size: 12,
                            family: 'Inter, sans-serif'
                          }
                        }
                      },
                      tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: 'white',
                        bodyColor: 'white',
                        borderColor: UI_CONFIG.CHART.COLORS.CLOSE_PRICE,
                        borderWidth: 1,
                        displayColors: true,
                        callbacks: {
                          label: function(context) {
                            const label = context.dataset.label || '';
                            const value = context.parsed.y;
                            return `${label}: ${value ? formatPrice(value, stockData.symbol) : 'N/A'}`;
                          }
                        }
                      }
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
                          color: UI_CONFIG.CHART.COLORS.GRID,
                          lineWidth: 1
                        },
                        ticks: {
                          color: UI_CONFIG.CHART.COLORS.TEXT,
                          font: {
                            size: 11,
                            family: 'Inter, sans-serif'
                          }
                        }
                      },
                      y: {
                        grid: {
                          color: UI_CONFIG.CHART.COLORS.GRID,
                          lineWidth: 1
                        },
                        ticks: {
                          color: UI_CONFIG.CHART.COLORS.TEXT,
                          font: {
                            size: 11,
                            family: 'Inter, sans-serif'
                          },
                          callback: function(value) {
                            return formatPrice(value, stockData.symbol);
                          }
                        }
                      }
                    },
                    interaction: {
                      mode: 'index',
                      intersect: false,
                    },
                    elements: {
                      line: {
                        tension: 0.1
                      }
                    }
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

          {/* Main Dashboard Content */}
          {!stockData && !error && (
            <div className="test bg-gray-800/60 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8 shadow-2xl min-h-96 mb-8">
              <div className="text-center text-gray-400">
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
              
                {/* Dashboard Content */}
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
              </div>
            </div>
          )}
          
          {/* Important Disclaimer */}
          <div className="bg-red-900/20 backdrop-blur-sm border-2 border-red-500/50 rounded-2xl p-8 shadow-2xl">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                <svg className="w-8 h-8 text-red-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-red-300 mb-4">{DISCLAIMER.TITLE}</h3>
                <div className="text-red-100 space-y-3 leading-relaxed">
                  <p className="font-semibold">
                    {DISCLAIMER.CONTENT.MAIN}
                  </p>
                  <p>
                    <strong>This is not investment advice.</strong> {DISCLAIMER.CONTENT.NOT_ADVICE}
                  </p>
                  <p>
                    <strong>Always consult with a qualified financial advisor</strong> {DISCLAIMER.CONTENT.CONSULT_ADVISOR}
                  </p>
                  <p className="text-sm font-medium bg-red-800/50 rounded-lg p-3 border border-red-600/30">
                    {DISCLAIMER.CONTENT.ACKNOWLEDGMENT}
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