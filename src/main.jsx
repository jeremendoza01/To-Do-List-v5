import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { AuthProvider } from "./auth/AuthProvider.jsx";
import { RealtimeProvider } from "./realtime/RealtimeProvider.jsx";
import { ThemeProvider } from "./theme/ThemeProvider.jsx";
import { ToastProvider } from "./toast/ToastProvider.jsx";
import "./index.css";
import router from "./routes/Router";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <RealtimeProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </RealtimeProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
);
