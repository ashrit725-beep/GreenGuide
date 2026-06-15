import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Leaf } from "lucide-react";

export default function ProtectedRoute({ children }) {
  const { user, ready } = useAuth();

  if (!ready || user === null) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-3">
        <Leaf className="h-8 w-8 text-primary animate-sway" strokeWidth={1.5} />
        <p className="text-muted-foreground text-sm">Growing your garden…</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
