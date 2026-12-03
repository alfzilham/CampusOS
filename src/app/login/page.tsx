"use client";
import { Navigate, useLocation } from "@/lib/router";
import { useDemo } from "@/lib/demo";
import Login from "@/views/public/Login";

export default function Page() {
  const { user } = useDemo();
  const loc = useLocation();
  const next = new URLSearchParams(loc.search).get("next");
  if (user) return <Navigate to={next && next.startsWith("/app") ? next : "/app"} replace />;
  return <Login />;
}
