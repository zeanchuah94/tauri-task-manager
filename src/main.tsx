import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./App.css";

// 初期化時にダークモードの設定を読み込む
if (typeof window !== 'undefined') {
  const saved = localStorage.getItem('darkMode');
  const isDark = saved ? saved === 'true' : false;
  if (isDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
