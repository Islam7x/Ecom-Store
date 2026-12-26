import { useEffect, useContext } from "react";
import { useLocation } from "react-router-dom";
import { NotificationContext } from "../context/NotificationContext";

/**
 * Clears notifications when the route changes.
 * Must be placed inside the Router component
 */
const NotificationRouteWatcher = () => {
  const location = useLocation();
  const { clearAllNotifications } = useContext(NotificationContext);

  useEffect(() => {
    clearAllNotifications();
  }, [location.pathname, clearAllNotifications]);

  return null; // This component doesn't render anything
};

export default NotificationRouteWatcher;
