import interactiveLight from "./assets/portal/presets/interactive-light.webp";
import interactiveDark from "./assets/portal/presets/interactive-dark.webp";
import clean from "./assets/portal/presets/clean.webp";
import event from "./assets/portal/presets/event.webp";
import overviewLight from "./assets/portal/presets/overview-light.webp";
import overviewDark from "./assets/portal/presets/overview-dark.webp";
import analysisLight from "./assets/portal/presets/analysis-light.webp";
import analysisDark from "./assets/portal/presets/analysis-dark.webp";
import transparent from "./assets/portal/presets/transparent.webp";

// Keyed by preset ID, as [light, dark]. Outdoor scenes look the same in both.
export const presetPictures: Record<string, [string, string]> = {
  interactive: [interactiveLight, interactiveDark],
  clean: [clean, clean],
  event: [event, event],
  overview: [overviewLight, overviewDark],
  analysis: [analysisLight, analysisDark],
  transparent: [transparent, transparent],
};
