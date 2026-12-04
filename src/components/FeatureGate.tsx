"use client";

import type { ReactNode } from "react";
import { Clock3 } from "lucide-react";
import { EmptyState, PageHeader } from "./ui/display";
import { useDemo } from "../lib/demo";
import { demoOnlyFeatures, isFeatureAvailable, type DemoOnlyFeature } from "../lib/features";

export function FeatureGate({ feature, children }: { feature: DemoOnlyFeature; children: ReactNode }) {
  const { demoMode } = useDemo();
  if (isFeatureAvailable(feature, demoMode)) return children;

  const details = demoOnlyFeatures[feature];
  return (
    <div className={`mx-auto ${details.width}`}>
      <PageHeader title={details.title} description={details.description} />
      <EmptyState icon={<Clock3 />} title="Segera hadir">{details.unavailable}</EmptyState>
    </div>
  );
}
