import { useEffect } from "react";
import { Navigate } from "react-router";
import { useAuthStore } from "~/stores/auth";

export default function Home() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (isAuthenticated) {
    return <Navigate to="/mis-examenes" replace />;
  }
  return <Navigate to="/login" replace />;
}
