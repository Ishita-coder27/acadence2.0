import { createContext, useCallback, useContext, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import API_BASE_URL from "../config";
import { AuthContext } from "./AuthContext";
import VerifyEmailDialog from "../components/VerifyEmailDialog";

const AppLauncherContext = createContext(() => {});

/** Returns openApp(name), which opens a linked app signed in as this learner. */
export const useAppLauncher = () => useContext(AppLauncherContext);

export function AppLauncherProvider({ children }) {
  const { token } = useContext(AuthContext);
  const [pendingApp, setPendingApp] = useState(null);

  const openApp = useCallback(
    async (app) => {
      // Browsers only allow a new tab during the click itself, so open it now
      // and point it at the app once the server has answered.
      const tab = window.open("", "_blank");
      if (!tab) {
        toast.error("Your browser blocked the new tab. Allow pop-ups for Acadence and try again.");
        return;
      }
      tab.opener = null;
      tab.document.title = "Opening…";
      tab.document.body.textContent = "Opening your app…";

      try {
        const { data } = await axios.post(
          `${API_BASE_URL}/api/sso/launch`,
          { app },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        tab.location.replace(data.url);
      } catch (error) {
        tab.close();
        if (error.response?.data?.code === "EMAIL_NOT_VERIFIED") setPendingApp(app);
        else if (error.response?.status !== 401) {
          toast.error(error.response?.data?.message || "Could not open the app. Please try again.");
        }
      }
    },
    [token]
  );

  return (
    <AppLauncherContext.Provider value={openApp}>
      {children}
      {pendingApp && (
        <VerifyEmailDialog
          onClose={() => setPendingApp(null)}
          onVerified={() => setPendingApp(null)}
        />
      )}
    </AppLauncherContext.Provider>
  );
}
