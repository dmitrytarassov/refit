import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import { DataQualityCard } from "../src/components/bottom/DataQualityCard";
import { POWER_DEFAULTS } from "../src/fit/power-defaults";
import { DICTIONARIES } from "../src/i18n/dictionaries";
import { LanguageContext } from "../src/i18n/language-context";
import type { Activity } from "../src/types/activity";

test("the quality card omits missing GPS scores and rounds half a percent up", () => {
  const activity: Activity = {
    fileName: "indoor.fit",
    file: new ArrayBuffer(0),
    fit: { ordered: [], messages: {}, errors: [] },
    records: [],
    verdicts: new Map(),
    report: {
      totalRecords: 0,
      withGps: 0,
      accepted: 0,
      rejectedBy: { "speed-gate": 0, hampel: 0, kalman: 0 },
    },
    totals: { durationSec: 0, timerSec: 0, distanceM: 0 },
    curve: [],
    speeds: [],
    grades: [],
    powers: [],
    powerStats: null,
    settings: POWER_DEFAULTS,
  };
  for (const lang of ["en", "ru"] as const) {
    const t = DICTIONARIES[lang];
    const html = renderToStaticMarkup(
      <LanguageContext value={{ lang, t, setLanguage: () => {} }}>
        <DataQualityCard activity={activity} />
      </LanguageContext>,
    );
    expect(html).not.toContain("100%");
    expect(html).not.toContain(t.charts.quality.trackClean);
    expect(html).toContain(t.charts.quality.noGps);
    expect(html).toContain(t.charts.noData.power);
  }
  activity.report.totalRecords = 200;
  activity.report.withGps = 200;
  activity.report.accepted = 29;
  activity.report.rejectedBy.hampel = 171;
  const html = renderToStaticMarkup(<DataQualityCard activity={activity} />);
  expect(html).toContain("15%");
});
