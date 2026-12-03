import React from 'react';
import ReactDOM from 'react-dom/client';
// import ErrorBoundary from "./ErrorBoundary";
// const RemoteButton = React.lazy(() => import("Remote/Button"));
import App from './App';
import './components/assets/scss/index.scss';
import reportWebVitals from './reportWebVitals';
import store from './store';
import { Provider } from 'react-redux';
console.log(
  '%c┌─────────────────────────────────────┐\n'
+ '│  crafted by Sandrine M\'ZE            │\n'
+ '│  React · TypeScript · Sass           │\n'
+ '│  Lighthouse  95 perf · 100 a11y      │\n'
+ '│  → sandrinemze@gmail.com             │\n'
+ '└─────────────────────────────────────┘',
  'color: #d45514; font-family: monospace; line-height: 1.6;'
);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  // <React.StrictMode>
  <Provider store={store}>
    <App />
  </Provider>
  // </React.StrictMode>
);
// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
