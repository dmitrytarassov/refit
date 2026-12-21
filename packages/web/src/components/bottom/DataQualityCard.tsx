import type { ReactElement } from "react";

import { QualityRing } from "./ui/QualityRing";

import { useGpsQuality } from "../../hooks/use-gps-quality";
import { useT } from "../../hooks/use-translation";
import type { Activity } from "../../types/activity";
import { HelpTip } from "../common/ui/HelpTip";
import "./DataQualityCard.css";

interface DataQualityCardProps {
  activity: Activity;
}

export function DataQualityCard({
  activity,
}: DataQualityCardProps): ReactElement {
  const { t } = useT();
  const gps = useGpsQuality(activity.report);
  const decodeErrors = activity.fit.errors.length;
  const isGood = decodeErrors === 0 && !gps.highRejectionRate;

  return (
    <section className="data-quality-card">
      <header>
        <h3>{t.charts.quality.title}</h3>
        <span
          className={`data-quality-chip ${isGood ? "is-good" : "is-cleaned"}`}
        >
          {isGood ? t.charts.quality.good : t.charts.quality.cleaned}
        </span>
      </header>
      <div className="data-quality-body">
        <ul className="data-quality-checklist">
          <li>
            <span
              className={`data-quality-icon ${decodeErrors > 0 ? "is-danger" : "is-success"}`}
            >
              {decodeErrors > 0 ? (
                <svg
                  viewBox="0 0 12 12"
                  width="12"
                  height="12"
                  aria-hidden="true"
                >
                  <path
                    d="M6 2.5v4.2M6 9.4v.1"
                    fill="none"
                    stroke="var(--danger)"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 12 12"
                  width="12"
                  height="12"
                  aria-hidden="true"
                >
                  <path
                    d="M2.5 6.5 5 9l4.5-5"
                    fill="none"
                    stroke="var(--success)"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </span>
            <div>
              <strong>
                {decodeErrors > 0
                  ? t.charts.quality.decodeIssues(decodeErrors)
                  : t.charts.quality.noDecodeErrors}
              </strong>
              <p>
                {decodeErrors > 0
                  ? t.charts.quality.decodeBad
                  : t.charts.quality.decodeGood}
              </p>
            </div>
          </li>
          <li>
            <span className="data-quality-icon is-brass" />
            <div>
              <strong>{t.charts.quality.powerSource}</strong>
              <p>
                {activity.powerStats
                  ? t.charts.quality.powerSourceText
                  : t.charts.noData.power}
              </p>
            </div>
          </li>
          <li>
            {!gps.clean ? (
              <span className="data-quality-icon is-brass" />
            ) : (
              <span className="data-quality-icon is-success">
                <svg
                  viewBox="0 0 12 12"
                  width="12"
                  height="12"
                  aria-hidden="true"
                >
                  <path
                    d="M2.5 6.5 5 9l4.5-5"
                    fill="none"
                    stroke="var(--success)"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            )}
            <div>
              <strong>{gps.title}</strong>
              <p>{gps.detail}</p>
            </div>
          </li>
        </ul>
        {gps.percent != null && (
          <div className="data-quality-score">
            <QualityRing percent={gps.percent} />
            <span>
              {t.charts.quality.score}{" "}
              <HelpTip text={t.metricHelp.gpsQuality} />
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
