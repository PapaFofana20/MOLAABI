import { useEffect } from "react";
import { settingsService } from "@/services/settingsService";
import { useStore } from "./useStore";

export function useSettings() {
  const settings = useStore(settingsService.store);

  useEffect(() => {
    settingsService.loadSettings();
  }, []);

  return { settings, update: settingsService.update, reset: settingsService.reset };
}
