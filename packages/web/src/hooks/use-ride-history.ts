import { useEffect, useMemo, useState } from "react";
import { computeTss } from "refit-core";

import { useManualFtp } from "./use-manual-ftp";

import { deleteRide } from "../db/delete-ride";
import { listRides } from "../db/list-rides";
import type { RideRow } from "../db/ride-row";

export function useRideHistory(): {
  rides: Array<Omit<RideRow, "file">>;
  loading: boolean;
  manualFtp: boolean;
  remove: (id: number) => void;
} {
  const [rides, setRides] = useState<Array<Omit<RideRow, "file">>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    listRides(controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) {
          setRides(rows);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, []);

  const remove = (id: number): void => {
    setRides((current) => current.filter((ride) => ride.id !== id));
    void deleteRide(id);
  };

  const { ftp } = useManualFtp();
  const summaries = useMemo(() => {
    if (ftp == null) {
      return rides;
    }
    return rides.map((ride) => ({
      ...ride,
      ftpWatts: ftp,
      tss:
        ride.normalizedPower == null
          ? undefined
          : computeTss(
              ride.timerSec ?? ride.durationSec,
              ride.normalizedPower,
              ftp,
            ),
    }));
  }, [rides, ftp]);

  return { rides: summaries, manualFtp: ftp != null, loading, remove };
}
