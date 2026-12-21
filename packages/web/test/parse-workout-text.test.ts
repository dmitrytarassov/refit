import { describe, expect, test } from "bun:test";

import { parseWorkoutText } from "../src/planner/parse-workout-text";
import { workoutSeconds } from "../src/planner/workout-totals";
import type { WorkoutBlock } from "../src/types/repeat-block";
import type { WorkoutStep } from "../src/types/workout-step";

/** FTP 100 keeps the fractions readable: 146 W → 1.46. */
const FTP = 100;

const steady = (
  seconds: number,
  watts: number,
  cadence?: WorkoutStep["cadence"],
): WorkoutStep => ({
  ...(cadence == null ? {} : { cadence }),
  kind: "steady",
  seconds,
  from: watts / FTP,
  to: watts / FTP,
});

const repeat = (times: number, steps: WorkoutStep[]): WorkoutBlock => ({
  kind: "repeat",
  times,
  skipLast: false,
  steps,
});

const SIMPLE = `Каденс по умолчанию · 80–95 об/мин
Разминка
5:00
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
5 мин

141–151Вт
Основная работа
1:05:00
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
1 ч 5 мин

151–163Вт
Заминка
5:00
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
5 мин

141–151Вт
`;

const INTERVALS = `Каденс по умолчанию · 80–95 об/мин
Разминка
16:00
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
5 мин

140–151Вт
5 мин

151–162Вт
3×
30 сек

209–220Вт
30 сек

151–162Вт
3 мин

151–162Вт
Основная работа
1:07:00
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
8×
5 мин

209–220Вт
75–85
2 мин

140–151Вт
75–85
11 мин

151–162Вт
Заминка
5:00
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
5 мин

151–162Вт
`;

const SPRINTS = `Каденс по умолчанию · 80–95 об/мин
Разминка
15:00
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
5 мин

140–151Вт
5 мин

151–162Вт
2×
20 сек

246–257Вт
40 сек

151–162Вт
3 мин

151–162Вт
Основная работа
16:48
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
3×
16 сек

—
110–140
ускорение сидя в седле
2 мин

151–162Вт
10 мин

151–162Вт
Заминка
5:00
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
5 мин

151–162Вт
`;

describe("parseWorkoutText", () => {
  const defaultCadence = { min: 80, max: 95 };

  test("imports a Markdown workout with one line of column headers", () => {
    const text = `Каденс по умолчанию\u00a0·\u00a0**80–95**\u00a0об/мин

### Разминка
**15:00**
ВРЕМЯМОЩНОСТЬКАДЕНС\u00a0· ОБ/МИН
**5 мин**
**128–138**Вт
**5 мин**
**138–148**Вт
**2×**
**20 сек**
**224–234**Вт
**40 сек**
**138–148**Вт
**3 мин**
**138–148**Вт

### Основная работа
**16:48**
ВРЕМЯМОЩНОСТЬКАДЕНС\u00a0· ОБ/МИН
**3×**
**16 сек**
**—**
110–140
ускорение сидя в седле
**2 мин**
**138–148**Вт
**10 мин**
**138–148**Вт

### Заминка
**5:00**
ВРЕМЯМОЩНОСТЬКАДЕНС\u00a0· ОБ/МИН
**5 мин**
**138–148**Вт`;
    const blocks = parseWorkoutText(text, FTP) ?? [];
    expect(blocks).toEqual([
      steady(300, 133, defaultCadence),
      steady(300, 143, defaultCadence),
      repeat(2, [
        steady(20, 229, defaultCadence),
        steady(40, 143, defaultCadence),
      ]),
      steady(180, 143, defaultCadence),
      repeat(3, [
        {
          kind: "free",
          seconds: 16,
          from: 0.5,
          to: 0.5,
          cadence: { min: 110, max: 140 },
          note: "ускорение сидя в седле",
        },
        steady(120, 143, defaultCadence),
      ]),
      steady(600, 143, defaultCadence),
      steady(300, 143, defaultCadence),
    ]);
    expect(workoutSeconds(blocks)).toBe(2208);
  });

  test("one steady step per section; the power band's midpoint becomes the target", () => {
    expect(parseWorkoutText(SIMPLE, FTP)).toEqual([
      steady(300, 146, defaultCadence),
      steady(3900, 157, defaultCadence),
      steady(300, 146, defaultCadence),
    ]);
  });

  test("a multiplier repeats the steps after it except the section's last one", () => {
    expect(parseWorkoutText(INTERVALS, FTP)).toEqual([
      // Warm-up 16:00
      steady(300, 146, defaultCadence),
      steady(300, 157, defaultCadence),
      repeat(3, [
        steady(30, 215, defaultCadence),
        steady(30, 157, defaultCadence),
      ]),
      steady(180, 157, defaultCadence),
      // Main 1:07:00
      repeat(8, [
        steady(300, 215, { min: 75, max: 85 }),
        steady(120, 146, { min: 75, max: 85 }),
      ]),
      steady(660, 157, defaultCadence),
      // Cool-down 5:00
      steady(300, 157, defaultCadence),
    ]);
  });

  test("parsed length matches the declared section durations", () => {
    const blocks = parseWorkoutText(INTERVALS, FTP) ?? [];
    expect(workoutSeconds(blocks)).toBe(16 * 60 + 67 * 60 + 5 * 60);

    const sprints = parseWorkoutText(SPRINTS, FTP) ?? [];
    expect(workoutSeconds(sprints)).toBe(15 * 60 + (16 * 60 + 48) + 5 * 60);
  });

  test("a free ride keeps its description and its cadence", () => {
    const blocks = parseWorkoutText(SPRINTS, FTP) ?? [];
    expect(blocks[4]).toEqual(
      repeat(3, [
        {
          kind: "free",
          seconds: 16,
          from: 0.5,
          to: 0.5,
          cadence: { min: 110, max: 140 },
          note: "ускорение сидя в седле",
        },
        steady(120, 157, defaultCadence),
      ]),
    );
    expect(blocks).toHaveLength(7);
    expect(blocks[2]).toEqual(
      repeat(2, [
        steady(20, 252, defaultCadence),
        steady(40, 157, defaultCadence),
      ]),
    );
  });

  test("the FTP sets the scale of the fractions", () => {
    const [warmUp] = parseWorkoutText(SIMPLE, 200) ?? [];
    expect(warmUp).toEqual({
      kind: "steady",
      seconds: 300,
      cadence: defaultCadence,
      from: 0.73,
      to: 0.73,
    });
  });

  test("a multiplier followed by a single step repeats that step", () => {
    const text = `Основная работа
15:00
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
3×
5 мин

200Вт
`;
    expect(parseWorkoutText(text, FTP)).toEqual([
      repeat(3, [steady(300, 200)]),
    ]);
  });

  test("a second multiplier closes the previous repeat", () => {
    const text = `Основная работа
20:00
ВРЕМЯ
МОЩНОСТЬ
КАДЕНС · ОБ/МИН
2×
1 мин

200Вт
1 мин

100Вт
4×
2 мин

300Вт
2 мин

100Вт
2 мин

120Вт
`;
    expect(parseWorkoutText(text, FTP)).toEqual([
      repeat(2, [steady(60, 200), steady(60, 100)]),
      repeat(4, [steady(120, 300), steady(120, 100)]),
      steady(120, 120),
    ]);
  });

  test("text without a section header is rejected", () => {
    expect(parseWorkoutText("5 мин\n\n141–151Вт\n", FTP)).toBeNull();
    expect(parseWorkoutText("", FTP)).toBeNull();
  });

  test("rejects invalid FTP before converting watts to fractions", () => {
    for (const ftp of [
      0,
      -100,
      49,
      600.5,
      200.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]) {
      expect(parseWorkoutText(SIMPLE, ftp)).toBeNull();
    }
  });

  test("rejects invalid counts and incomplete repeats before expansion", () => {
    for (const count of [
      "0×",
      "-3×",
      "2.5×",
      "2,5×",
      "100×",
      `${"9".repeat(310)}×`,
      "3×\n2×",
    ]) {
      expect(parseWorkoutText(INTERVALS.replace("3×", count), FTP)).toBeNull();
    }
    expect(parseWorkoutText(`${SIMPLE}\n3×`, FTP)).toBeNull();
    expect(
      parseWorkoutText(INTERVALS.replace("3×", "99×"), FTP)?.[2],
    ).toMatchObject({
      kind: "repeat",
      times: 99,
    });
  });

  test("rejects invalid durations and power before accepting any section", () => {
    for (const minutes of ["0", "9".repeat(16), "9".repeat(310)]) {
      expect(
        parseWorkoutText(SIMPLE.replace("\n5 ", `\n${minutes} `), FTP),
      ).toBeNull();
    }
    expect(
      parseWorkoutText(SIMPLE.replace("141–151", "9".repeat(310)), FTP),
    ).toBeNull();
  });

  test("a missing cadence preserves the preceding power", () => {
    const text = SIMPLE.replace(/141–151[^\n]+/u, "$&\n—");
    expect(parseWorkoutText(text, FTP)).toEqual(parseWorkoutText(SIMPLE, FTP));
  });

  test("adjacent section headers without titles retain all steps", () => {
    const text = SIMPLE.replace(/\n[^\n]+\n[\d:]+\n/gu, "\n");
    expect(parseWorkoutText(text, FTP)).toEqual(parseWorkoutText(SIMPLE, FTP));
  });

  test("reads the default from each import and keeps a local target without a header", () => {
    const body = "ВРЕМЯМОЩНОСТЬКАДЕНС · ОБ/МИН\n1 мин\n100Вт\n90\n2 мин\n100Вт";
    expect(parseWorkoutText(body, FTP)).toEqual([
      steady(60, 100, { min: 90, max: 90 }),
      steady(120, 100),
    ]);
    expect(
      parseWorkoutText(`Каденс по умолчанию · 60-70 об/мин\n${body}`, FTP),
    ).toEqual([
      steady(60, 100, { min: 90, max: 90 }),
      steady(120, 100, { min: 60, max: 70 }),
    ]);
  });
});
