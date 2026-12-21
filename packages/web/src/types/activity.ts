import type {
  CleanResult,
  CurvePoint,
  FitRecord,
  SessionPowerStats,
} from "refit-core";
import type { FitFile, rideTotals } from "refit-core/fit";

import type { RideSettings } from "./ride-settings";

export interface Activity {
  fileName: string;
  file: ArrayBuffer;
  title?: string;
  fit: FitFile;
  records: FitRecord[];
  verdicts: CleanResult["verdicts"];
  report: CleanResult["report"];
  totals: ReturnType<typeof rideTotals>;
  curve: CurvePoint[];
  speeds: Array<number | undefined>;
  grades: Array<number | undefined>;
  powers: Array<number | undefined>;
  powerStats: SessionPowerStats | null;
  settings: RideSettings;
}
