// =============================================================================
// CONFIGURATION CONSTANTS
// =============================================================================
// This file contains all configuration constants, API keys, and URLs
// Make sure to replace placeholder values with your actual credentials

// =============================================================================
// FIREBASE CONFIGURATION
// =============================================================================
export const FIREBASE_CONFIG = {
  // Use demo configuration if no environment variables are set
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "demo-api-key",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "demo-project.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "demo-project",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "demo-project.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:123456789:web:demo-app-id"
};

// =============================================================================
// API ENDPOINTS AND KEYS
// =============================================================================
// AlphaVantage Stock Data API
export const STOCK_API = {
  BASE_URL: "https://www.alphavantage.co/query",
  API_KEY: import.meta.env.VITE_STOCK_API_KEY || "demo",

  // AlphaVantage API Functions
  FUNCTIONS: {
    // Current stock quote (latest price, volume, daily change)
    GLOBAL_QUOTE: "GLOBAL_QUOTE",

    // Historical daily data (OHLC raw data - FREE)
    TIME_SERIES_DAILY: "TIME_SERIES_DAILY",

    // Intraday data (real-time/near real-time updates)
    TIME_SERIES_INTRADAY: "TIME_SERIES_INTRADAY",

    // Symbol search for stock lookup/autocomplete
    SYMBOL_SEARCH: "SYMBOL_SEARCH",

    // Check if markets are open/closed
    MARKET_STATUS: "MARKET_STATUS",

    // Technical Indicators (optional - we calculate client-side)
    TECHNICAL_INDICATORS: {
      SMA: "SMA",
      RSI: "RSI",
      MACD: "MACD",
      EMA: "EMA",
    },
  },

  // Default parameters for each function
  PARAMETERS: {
    GLOBAL_QUOTE: {
      function: "GLOBAL_QUOTE",
      datatype: "json",
    },
    TIME_SERIES_DAILY: {
      function: "TIME_SERIES_DAILY",
      outputsize: "compact", // compact (100 days) or full (20+ years)
      datatype: "json",
    },
    TIME_SERIES_INTRADAY: {
      function: "TIME_SERIES_INTRADAY",
      interval: "5min", // 1min, 5min, 15min, 30min, 60min
      outputsize: "compact",
      datatype: "json",
    },
    SYMBOL_SEARCH: {
      function: "SYMBOL_SEARCH",
      datatype: "json",
    },
    MARKET_STATUS: {
      function: "MARKET_STATUS",
    },
  },

  // Response data keys for parsing AlphaVantage responses
  RESPONSE_KEYS: {
    GLOBAL_QUOTE: "Global Quote",
    TIME_SERIES_DAILY: "Time Series (Daily)",
    TIME_SERIES_INTRADAY: "Time Series",
    SYMBOL_SEARCH: "bestMatches",
    MARKET_STATUS: "markets",
    METADATA: "Meta Data",
  },
};

// Google Gemini AI API
export const GEMINI_API = {
  BASE_URL: "https://generativelanguage.googleapis.com/v1beta/models",
  MODEL: "gemini-2.0-flash-exp",
  API_KEY: import.meta.env.VITE_GEMINI_API_KEY || "your-gemini-api-key-here",
  ENDPOINT: "generateContent"
};

// =============================================================================
// TECHNICAL ANALYSIS PARAMETERS
// =============================================================================
export const TECHNICAL_INDICATORS = {
  SMA: {
    SHORT_PERIOD: 50,
    LONG_PERIOD: 200
  },
  RSI: {
    PERIOD: 14,
    OVERBOUGHT_THRESHOLD: 70,
    OVERSOLD_THRESHOLD: 30
  },
  MACD: {
    FAST_PERIOD: 12,
    SLOW_PERIOD: 26,
    SIGNAL_PERIOD: 9
  },
  EMA: {
    DEFAULT_PERIOD: 20
  }
};

// =============================================================================
// MOCK DATA CONFIGURATION
// =============================================================================
export const MOCK_DATA = {
  DAYS_COUNT: 60,
  BASE_PRICE: 150,
  MIN_VOLUME: 1000000,
  MAX_VOLUME_ADDITION: 500000,
  PRICE_VARIATION: 0.1, // 10% variation
  SINE_AMPLITUDE: 0.05   // 5% sine wave amplitude
};

// =============================================================================
// UI CONFIGURATION
// =============================================================================
export const UI_CONFIG = {
  CHART: {
    HEIGHT: 400,
    COLORS: {
      CLOSE_PRICE: 'rgb(59, 130, 246)',     // Blue
      CLOSE_PRICE_BG: 'rgba(59, 130, 246, 0.1)',
      SMA_50: 'rgb(34, 197, 94)',           // Green
      SMA_200: 'rgb(239, 68, 68)',          // Red
      GRID: 'rgba(75, 85, 99, 0.3)',
      TEXT: 'rgb(156, 163, 175)'
    },
    DASH_PATTERNS: {
      SMA_50: [5, 5],
      SMA_200: [10, 5]
    }
  },
  ANIMATIONS: {
    LOADING_TIMEOUT: 1000,
    TRANSITION_DURATION: 300
  }
};

// =============================================================================
// APPLICATION SETTINGS
// =============================================================================
export const APP_CONFIG = {
  NAME: "Stock Advisor",
  DESCRIPTION: "AI-powered Stock Market Technical Analysis Dashboard",
  VERSION: "1.0.0",
  AUTHOR: "Your Company",
  
  // Development settings
  DEV_SERVER: {
    PORT: 3000,
    OPEN_BROWSER: true
  },
  
  // Error messages
  ERRORS: {
    FIREBASE_AUTH_FAILED: "Firebase authentication failed. Please check your configuration.",
    STOCK_DATA_FETCH_FAILED: "Failed to fetch stock data. Please try again.",
    AI_RECOMMENDATION_FAILED: "Unable to generate AI recommendation at this time.",
    INVALID_STOCK_SYMBOL: "Please enter a valid stock symbol.",
    API_KEY_MISSING: "API key is missing. Please check your configuration."
  },
  
  // Success messages
  MESSAGES: {
    DATA_LOADED: "Stock data loaded successfully",
    ANALYSIS_COMPLETE: "Technical analysis completed"
  }
};

// =============================================================================
// VALIDATION PATTERNS
// =============================================================================
export const VALIDATION = {
  STOCK_SYMBOL: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 10,
    PATTERN: /^[A-Z]{1,10}$/,
    ERROR_MESSAGE: "Stock symbol must be 1-10 uppercase letters"
  }
};

// =============================================================================
// DISCLAIMER TEXT
// =============================================================================
export const DISCLAIMER = {
  TITLE: "IMPORTANT DISCLAIMER",
  CONTENT: {
    MAIN: "The information, analysis, and recommendations provided by this Stock Advisor application are for informational and educational purposes only and do not constitute financial advice.",
    NOT_ADVICE: "This is not investment advice. All stock market investments carry inherent risks, including the potential loss of principal. Past performance does not guarantee future results. The AI-generated recommendations are based on technical analysis algorithms and should not be considered as personalized investment advice.",
    CONSULT_ADVISOR: "Always consult with a qualified financial advisor before making any investment decisions. Consider your individual financial situation, risk tolerance, and investment objectives. Do your own research and due diligence before investing in any security.",
    ACKNOWLEDGMENT: "By using this application, you acknowledge that you understand these risks and that any investment decisions are made at your own discretion and responsibility."
  }
};

// =============================================================================
// AI PROMPT TEMPLATES
// =============================================================================
export const AI_PROMPTS = {
  FINANCIAL_ANALYSIS: (stockSymbol, latestPrice, indicators) => `
You are a seasoned financial analyst with decades of experience in stock market analysis. Please analyze the following technical data for ${stockSymbol} and provide a comprehensive recommendation.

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

Format your response in a professional, concise manner suitable for investment decision-making.
  `.trim()
};

// =============================================================================
// EXPORT DEFAULT CONFIG OBJECT
// =============================================================================
export default {
  FIREBASE_CONFIG,
  STOCK_API,
  GEMINI_API,
  TECHNICAL_INDICATORS,
  MOCK_DATA,
  UI_CONFIG,
  APP_CONFIG,
  VALIDATION,
  DISCLAIMER,
  AI_PROMPTS
};