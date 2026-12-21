import { buildDownloadFile } from "../fit/build-download-file";
import type { Activity } from "../types/activity";
import type { DownloadOptions } from "../types/download-options";

export function useEnhanceDownload(activity: Activity): {
  hasDevicePower: boolean;
  download: (options: DownloadOptions) => void;
} {
  const hasDevicePower = activity.records.some(
    (record) => typeof record.power === "number",
  );

  const download = async (options: DownloadOptions): Promise<void> => {
    const file = await buildDownloadFile(activity, options);
    const blob = new Blob([file], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${activity.fileName.replace(/\.fit$/i, "")}.enhanced.fit`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return { hasDevicePower, download };
}
