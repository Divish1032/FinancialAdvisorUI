# 📈 Stock Advisor - AI-Powered Technical Analysis Dashboard

A modern React application for stock market technical analysis powered by AI recommendations and interactive charts.

## ✨ Features

- **Interactive Stock Charts** - Real-time price visualization with Chart.js
- **Technical Indicators** - SMA (50/200-day), RSI, MACD calculations
- **AI-Powered Recommendations** - Google Gemini AI analysis and investment advice
- **Firebase Authentication** - Secure user authentication
- **Modern UI** - Tailwind CSS with glass-morphism design
- **Responsive Design** - Works on desktop and mobile devices
- **Real-time Data** - Stock price fetching and analysis

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ 
- npm or yarn package manager
- Firebase project (for authentication)
- Google Gemini API key (for AI recommendations)
- Stock data API key (optional - uses mock data by default)

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd Financial\ Advisor\ -\ UI
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your actual API keys:
   ```env
   # Firebase Configuration
   VITE_FIREBASE_API_KEY=your-firebase-api-key
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
   VITE_FIREBASE_APP_ID=your-app-id
   
   # Google Gemini AI API
   VITE_GEMINI_API_KEY=your-gemini-api-key
   
   # Stock Data API (Optional)
   VITE_STOCK_API_BASE_URL=https://your-stock-api.com
   VITE_STOCK_API_KEY=your-stock-api-key
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   - Navigate to `http://localhost:3000`
   - The app should load with the Stock Advisor dashboard

## 🔧 Configuration

### Firebase Setup

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com)
2. Enable Authentication (Anonymous and/or Email/Password)
3. Create a Firestore database (optional, for future watchlist features)
4. Copy your Firebase config and add to `.env`

### Google Gemini API Setup

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create an API key for Gemini
3. Add the key to your `.env` file as `VITE_GEMINI_API_KEY`

### Stock Data API Setup (Optional)

The app uses mock data by default. To use real stock data:

1. Choose a provider (Alpha Vantage, IEX Cloud, Financial Modeling Prep, etc.)
2. Get an API key from your chosen provider
3. Update the `STOCK_API` configuration in `src/config/constants.js`
4. Uncomment the real API call in `fetchStockData()` function

## 📁 Project Structure

```
src/
├── config/
│   └── constants.js         # All configuration constants
├── App.jsx                  # Main application component
├── main.jsx                 # React entry point
└── index.css               # Global styles and Tailwind

Root files:
├── package.json            # Dependencies and scripts
├── index.html              # HTML entry point
├── vite.config.js          # Vite configuration
├── tailwind.config.js      # Tailwind CSS configuration
├── postcss.config.js       # PostCSS configuration
├── .env.example            # Environment variables template
└── README.md               # This file
```

## 🛠️ Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🎨 Customization

### Technical Indicators

Modify parameters in `src/config/constants.js`:

```javascript
export const TECHNICAL_INDICATORS = {
  SMA: {
    SHORT_PERIOD: 50,    // Change 50-day SMA period
    LONG_PERIOD: 200     // Change 200-day SMA period
  },
  RSI: {
    PERIOD: 14,          // RSI calculation period
    OVERBOUGHT_THRESHOLD: 70,
    OVERSOLD_THRESHOLD: 30
  },
  MACD: {
    FAST_PERIOD: 12,
    SLOW_PERIOD: 26,
    SIGNAL_PERIOD: 9
  }
};
```

### Chart Colors

Update chart colors in the UI_CONFIG section:

```javascript
export const UI_CONFIG = {
  CHART: {
    COLORS: {
      CLOSE_PRICE: 'rgb(59, 130, 246)',     // Blue
      SMA_50: 'rgb(34, 197, 94)',           // Green  
      SMA_200: 'rgb(239, 68, 68)',          // Red
      // ... more colors
    }
  }
};
```

### Mock Data

Adjust mock data generation parameters:

```javascript
export const MOCK_DATA = {
  DAYS_COUNT: 60,           // Number of days to generate
  BASE_PRICE: 150,          // Starting price
  PRICE_VARIATION: 0.1,     // 10% price variation
  // ... more parameters
};
```

## 🔒 Security Notes

- Never commit `.env` files with real API keys
- Use environment variables for all sensitive data
- The app includes proper error handling for missing API keys
- Firebase authentication provides secure user management

## 📱 Mobile Support

The app is fully responsive and works on:
- Desktop browsers
- Tablets
- Mobile phones
- Progressive Web App (PWA) ready

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## ⚠️ Disclaimer

This application is for educational and informational purposes only. It does not provide financial advice. Always consult with a qualified financial advisor before making investment decisions. Past performance does not guarantee future results.

## 🆘 Support

If you encounter any issues:

1. Check the [Issues](https://github.com/your-username/your-repo/issues) page
2. Create a new issue with detailed information
3. Include your environment details and error messages

---

**Made with ❤️ using React, Vite, Tailwind CSS, Chart.js, and Firebase**
