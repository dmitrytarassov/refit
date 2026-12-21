import "./SettingsPage.css";
import { deferCall } from "just-defer-call";
import { X } from "lucide-react";
import type { ReactElement } from "react";

import { CyclistScene } from "./CyclistScene";
import { nextMass } from "./next-mass";
import { sceneFromSettings } from "./scene-from-settings";

import { POWER_DEFAULTS } from "../../fit/power-defaults";
import { MASS_FIELDS } from "../../fit/ride-input-limits";
import { useManualFtp } from "../../hooks/use-manual-ftp";
import { useMassSettings } from "../../hooks/use-mass-settings";
import { usePowerSettings } from "../../hooks/use-power-settings";
import { useT } from "../../hooks/use-translation";
import type { Language } from "../../types/language";
import { BottleListEditor } from "../power-settings/BottleListEditor";
import { PowerSettingsPanel } from "../power-settings/PowerSettingsPanel";
import { RideNumberInput } from "../power-settings/RideNumberInput";

export function SettingsPage(): ReactElement {
  const { settings, update } = usePowerSettings();
  const { ftp, save } = useManualFtp();
  const { mass, save: saveMass } = useMassSettings();
  const { t, lang, setLanguage } = useT();

  const updateBottles = (bottles: number[]): void => {
    if (mass == null && bottles.length === 0) {
      return;
    }
    saveMass({
      ...POWER_DEFAULTS.mass,
      ...mass,
      bottlesMl: bottles.length > 0 ? bottles : undefined,
    });
  };

  const scene = sceneFromSettings(settings ?? POWER_DEFAULTS);

  return (
    <section className="settings-page">
      <div className="settings-main">
        <h2>{t.settings.title}</h2>
        <article className="settings-card">
          <h3>{t.language.settingsTitle}</h3>
          <p>{t.language.settingsText}</p>
          <div className="settings-language-buttons">
            {(["en", "ru"] as Language[]).map((option) => (
              <button
                key={option}
                type="button"
                className={
                  lang === option
                    ? "settings-language-button is-active"
                    : "settings-language-button"
                }
                onClick={deferCall(setLanguage, option)}
              >
                {option === "en" ? t.language.english : t.language.russian}
              </button>
            ))}
          </div>
        </article>
        <article className="settings-card">
          <h3>{t.settings.powerDefaults.title}</h3>
          <p>{t.settings.powerDefaults.text}</p>
          {settings != null && (
            <PowerSettingsPanel settings={settings} onChange={update} />
          )}
        </article>
        <article className="settings-card">
          <h3>{t.settings.weight.title}</h3>
          <p>
            {t.settings.weight.text(
              POWER_DEFAULTS.mass.riderKg,
              POWER_DEFAULTS.mass.bikeKg,
              POWER_DEFAULTS.mass.gearKg ?? 2,
            )}
          </p>
          <div className="settings-ftp-row">
            {MASS_FIELDS.map((key) => (
              <label key={key}>
                <span>{t.settings.weight[key]}</span>
                <span className="settings-ftp-field">
                  <RideNumberInput
                    field={key}
                    placeholder={String(POWER_DEFAULTS.mass[key])}
                    value={mass?.[key]}
                    onChange={(value) => saveMass(nextMass(mass, key, value))}
                    onClear={deferCall(saveMass, nextMass(mass, key, null))}
                  />
                </span>
              </label>
            ))}
            {mass != null && (
              <button
                type="button"
                className="settings-ftp-clear settings-mass-clear"
                aria-label={t.settings.weight.clear}
                onClick={deferCall(saveMass, null)}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </article>
        <article className="settings-card">
          <h3>{t.settings.bottles.title}</h3>
          <p>{t.settings.bottles.text}</p>
          <BottleListEditor
            bottles={mass?.bottlesMl ?? []}
            onChange={updateBottles}
          />
        </article>
        <article className="settings-card">
          <h3>{t.settings.ftp.title}</h3>
          <p>{t.settings.ftp.text}</p>
          <div className="settings-ftp-row">
            <label>
              <span>{t.settings.ftp.label}</span>
              <span className="settings-ftp-field">
                <RideNumberInput
                  field="ftp"
                  placeholder={t.settings.ftp.placeholder}
                  value={ftp}
                  onChange={save}
                  onClear={deferCall(save, null)}
                />
                {ftp != null && (
                  <button
                    type="button"
                    className="settings-ftp-clear"
                    aria-label={t.settings.ftp.clear}
                    onClick={deferCall(save, null)}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </span>
            </label>
            <span className="settings-ftp-unit">{t.common.units.w}</span>
          </div>
        </article>
      </div>
      <aside className="settings-scene" aria-hidden="true">
        <CyclistScene
          bike={scene.bike}
          position={scene.position}
          surface={scene.surface}
        />
      </aside>
    </section>
  );
}
