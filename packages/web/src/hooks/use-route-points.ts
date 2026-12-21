import { routePoints } from "../fit/route-points";
import { unwrapRoute } from "../route/unwrap-route";
import type { Activity } from "../types/activity";

export function useRoutePoints(
  activity: Activity,
  original = false,
  originLon?: number,
): Array<[number, number]> {
  return unwrapRoute(routePoints(activity, original), originLon);
}
