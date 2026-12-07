import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { Shell } from "@/components/governance/shell";
import { LEGACY_STATE_KEY, PERSISTED_STATE_KEY, useGov } from "@/lib/governance/store";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  useEffect(() => {
    const storage = window.localStorage;
    if (storage.getItem(PERSISTED_STATE_KEY) === null) {
      const savedState = storage.getItem(LEGACY_STATE_KEY);
      if (savedState !== null) storage.setItem(PERSISTED_STATE_KEY, savedState);
    }
    void useGov.persist.rehydrate();
  }, []);

  return <Shell />;
}
