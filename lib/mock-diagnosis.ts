import type { DiagnosisResult } from "./types";
import { getModel, type MetaModelId } from "./models";

export function mockDiagnosis(modelId: MetaModelId | string): DiagnosisResult {
  const model = getModel(modelId);

  return {
    summary:
      "The breadboard photo shows a 5 V digital loop around an ATmega / Arduino-style MCU, an LED indicator, and a tactile switch. Power rails look present, but the LED current-limiting resistor appears on the wrong rail and one jumper may be floating.",
    confidence: model.id === "sam-3.1" ? 0.91 : 0.86,
    model: model.id,
    components: [
      "ATmega328P / Arduino Uno header",
      "Red LED (D1)",
      "220 Ω resistor (R1) — placement uncertain",
      "Tactile push-button (S1)",
      "+5 V / GND power rails",
      "Assorted jumper wires",
    ],
    logicFlow: [
      {
        id: "p1",
        title: "Power domain",
        detail:
          "USB / barrel input → 5 V rail → MCU VCC. Ground rail continuity looks intact on the photographed columns.",
        status: "ok",
      },
      {
        id: "p2",
        title: "Input path",
        detail:
          "Switch S1 should pull a digital pin to GND with an internal or external pull-up. The photographed jumper may miss the MCU pin row.",
        status: "warn",
      },
      {
        id: "p3",
        title: "Output path",
        detail:
          "MCU GPIO → series resistor → LED anode → cathode to GND. R1 currently sits on the positive rail instead of the LED branch.",
        status: "error",
      },
      {
        id: "p4",
        title: "Firmware expectation",
        detail:
          "If pinMode is OUTPUT and digitalWrite HIGH, the LED should light. With R1 miswired, the pin may short or the LED may stay dark.",
        status: "warn",
      },
    ],
    findings: [
      {
        id: "f1",
        title: "LED resistor on the wrong rail",
        tip: "Move R1 in series with the LED anode (GPIO → resistor → LED → GND). Do not park it only on the +5 V bus.",
        severity: "error",
      },
      {
        id: "f2",
        title: "Possible floating switch jumper",
        tip: "Confirm the yellow jumper lands on the same breadboard row as the MCU input pin, then enable INPUT_PULLUP.",
        severity: "warn",
      },
      {
        id: "f3",
        title: "No obvious reverse-polarity on the LED",
        tip: "Flat cathode edge toward GND looks correct. Recheck if the LED still fails after fixing R1.",
        severity: "ok",
      },
    ],
    usedLiveApi: false,
  };
}

export function mockChatReply(question: string, diagnosis: DiagnosisResult | null) {
  const q = question.toLowerCase();

  if (!diagnosis) {
    return "Upload a breadboard photo and run analysis first. I will then walk through power, input, and output paths with you.";
  }

  if (q.includes("led") || q.includes("light") || q.includes("resistor")) {
    return "The LED branch is the highest-priority fault: GPIO should feed a series resistor, then the LED, then GND. A resistor sitting only on the +5 V rail will either short the pin or leave the LED dark. Re-seat R1 in series and test with a simple blink sketch.";
  }

  if (q.includes("button") || q.includes("switch") || q.includes("input")) {
    return "Treat S1 as an active-low input: one side to GND, the other to the MCU pin, with INPUT_PULLUP. If the jumper is one row off, the pin floats and your firmware will look random.";
  }

  if (q.includes("power") || q.includes("5v") || q.includes("gnd")) {
    return "Power rails look continuous in the photo. Probe 5 V at MCU VCC and confirm GND is shared between the USB supply, the LED cathode, and the switch. Most student faults are still in the signal path rather than the supply.";
  }

  return `Using ${diagnosis.model}, the working theory is a miswired LED series resistor plus a possible floating switch jumper. Ask about the LED, the button, or the 5 V rail and I will drill into that path.`;
}
