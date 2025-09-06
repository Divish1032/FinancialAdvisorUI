import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { FIREBASE_CONFIG } from './config/constants.js'

// Global Firebase configuration
window.__firebase_config = FIREBASE_CONFIG;

// Optional: Set initial auth token if available
// window.__initial_auth_token = "your-custom-token-here";

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)