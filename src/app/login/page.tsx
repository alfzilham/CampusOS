"use client";
import { Navigate, useLocation } from "@/lib/router";
import { useAppState } from "@/lib/app-state";
import Login from "@/views/public/Login";

export default function Page() {
  const { user } = useAppState();
  const loc = useLocation();
  const next = new URLSearchParams(loc.search).get("next");
  if (user) return <Navigate to={next && next.startsWith("/app") ? next : "/app"} replace />;
  return <Login />;
}
