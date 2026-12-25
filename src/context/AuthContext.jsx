import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { getCurrentUser, restoreSession } from "../lib/user";

const AuthContext = createContext({
  user: null,
  status: "ready",
  error: null,
  refreshAuth: async () => null,
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("checking");
  const [error, setError] = useState(null);
  const mounted = useRef(false);

  const refreshAuth = useCallback(async () => {
    setStatus("checking");
    setError(null);
    try {
      const restoredUser = await restoreSession();
      if (mounted.current) {
        setUser(restoredUser);
        setStatus("ready");
      }
      return restoredUser;
    } catch (restoreError) {
      if (mounted.current) {
        setUser(null);
        setError(restoreError);
        setStatus("error");
      }
      return null;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const syncLocalAuth = () => {
      setUser(getCurrentUser());
      setError(null);
      setStatus("ready");
    };
    const syncRemoteAuth = async () => {
      try {
        const restoredUser = await restoreSession();
        if (mounted.current) {
          setUser(restoredUser);
          setError(null);
          setStatus("ready");
        }
      } catch (restoreError) {
        if (mounted.current) {
          setUser(null);
          setError(restoreError);
          setStatus("error");
        }
      }
    };

    window.addEventListener("auth:changed", syncLocalAuth);
    window.addEventListener("storage", syncRemoteAuth);
    syncRemoteAuth();

    return () => {
      mounted.current = false;
      window.removeEventListener("auth:changed", syncLocalAuth);
      window.removeEventListener("storage", syncRemoteAuth);
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, error, refreshAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
