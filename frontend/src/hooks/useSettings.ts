import { useEffect } from "react";
import { settingsLoad } from "@/services/loadingState";
import { settingsService } from "@/services/settingsService";
import { useStore } from "./useStore";

export function useSettings() {
  const settings = useStore(settingsService.store);
  const load = useStore(settingsLoad);

  useEffect(() => {
    void settingsService.loadSettings();
  }, []);

  return {
    settings,
    loading: load.loading || (!load.loaded && !load.error),
    error: load.error,
    reload: settingsService.reloadSettings,
    update: settingsService.update,
    reset: settingsService.reset,
  };
}
