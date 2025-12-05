import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { validateEnvironmentVariables } from './lib/env-validation'

// Validate environment variables on startup (non-blocking)
// This only logs warnings in development, doesn't break the app
validateEnvironmentVariables()

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element with id "root" was not found in the document.')
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
