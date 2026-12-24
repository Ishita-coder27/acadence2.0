import { useContext } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { token } = useContext(AuthContext);
  const location = useLocation();
  // Remember the page, so logging in continues where the person was going.
  return token ? children : <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
}
