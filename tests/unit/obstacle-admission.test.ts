import { expect, it, vi } from "vitest";
import { createCertifiedSchedule } from "@/modes/endless/rules/certified-schedule";
import { STANDARD_PROFILE } from "@/modes/endless/rules/profiles";
import * as separation from "@/modes/endless/rules/obstacle-separation";
import { createOverlappingOpeningFixture } from "../fixtures/cadence-failure";

it("exhausts the browser fixture opening solely because the separation gate rejects it", () => {
  const gate = vi.spyOn(separation, "hasSeparatedObstacles");
  try {
    const blocked = createOverlappingOpeningFixture();
    blocked.start();
    expect(blocked.getSnapshot()).toMatchObject({ state: "ended", cadenceFailure: true });
    expect(gate.mock.results.filter(({ value }) => value === false)).toHaveLength(128);
    gate.mockReturnValue(true);
    const ungated = createOverlappingOpeningFixture();
    ungated.start();
    expect(ungated.getSnapshot()).toMatchObject({ state: "active", cadenceFailure: false });
  } finally {
    gate.mockRestore();
  }
});

it("rejects two aircraft sharing a flight path without rejecting a separated compound", () => {
  const clock = { activeMs: 0, ordinaryMs: 0, ordinaryAngle: 0, angle: 0, excludedUntil: 0, tierFloor: 5 };
  const speed = STANDARD_PROFILE.speedDegreesPerMs[4] + 0.016;
  const opening = [
    { patternId: "high-aircraft", centerMs: 4000 },
    { patternId: "kiosk", centerMs: 4000 + 180 / speed },
    { patternId: "high-aircraft", centerMs: 4000 + 360 / speed },
  ];
  const schedule = createCertifiedSchedule(STANDARD_PROFILE);
  expect(schedule.admitSequence(opening, clock)).toBeNull();
  expect(schedule.encounters()).toEqual([]);
  expect(schedule.pacing()).toEqual([]);
  expect(schedule.admitSequence(opening.map((item, index) =>
    index === 2 ? { ...item, centerMs: item.centerMs + 100 } : item), clock)).toHaveLength(3);
  expect(schedule.encounters().flatMap(({ certificate }) => certificate.solids.map(({ id }) => id))).toEqual(["1:0", "2:0", "3:0"]);
  expect(createCertifiedSchedule(STANDARD_PROFILE).admit("kiosk-high", 4000, clock)?.certificate.solids).toHaveLength(2);
});
