import React from "react";
import ReactDOM from "react-dom/client";
import axios from "axios";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import API_BASE_URL from "./config";
import { AuthProvider } from "./context/AuthContext";
import { startSuite } from "./suite/suite";
import { wakeServer } from "./suite/wake";
import "./index.css";
import "./suite/suite.css";
import "./app.css";
import "./study.css";

startSuite("acadence");
wakeServer(axios, `${API_BASE_URL}/api/health`);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
