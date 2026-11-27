/**
 * Global URL Redirects Map
 * Used by:
 * - src/middleware.ts (for runtime 301 redirects)
 * - src/app/sitemap_product/[chunk]/route.ts (to ensure sitemaps never emit redirecting or delisted product URLs)
 */

export const REDIRECT_MAP: Record<string, string> = {
  // Categories merged / removed / renamed in the 2026-11-27 category restructure (v1 + v2)
  "/category/other-power-tools": "/category/power-tools",
  "/category/depth-micrometer": "/category/micrometers",
  "/category/digital-indicator": "/category/dial-indicators",
  "/category/soldering-elements": "/category/soldering-spares",
  "/category/kapton-tape": "/category/tapes",
  "/category/multimeter": "/category/multimeters",
  "/category/clamp-meter": "/category/clamp-meters",
  "/category/insulation-tester": "/category/insulation-testers",
  "/category/earth-resistance-tester": "/category/earth-testers",
  "/category/electrical-tester": "/category/voltage-testers",
  "/category/power-analyzer": "/category/power-analyzers",
  "/category/hipot-tester": "/category/hipot-testers",
  "/category/calibrator": "/category/calibrators",
  "/category/panel-meter-controller": "/category/panel-meters",
  "/category/test-probes-leads": "/category/test-leads-and-probes",
  "/category/component-testing": "/category/component-testers",
  "/category/oscilloscope": "/category/oscilloscopes",
  "/category/power-supply": "/category/dc-power-supplies",
  "/category/function-generator": "/category/function-generators",
  "/category/dc-electronic-load-tester": "/category/dc-electronic-loads",
  "/category/spectrum-analyzer": "/category/spectrum-analyzers",
  "/category/temperature-meter": "/category/thermometers",
  "/category/thermal-imager": "/category/thermal-cameras",
  "/category/environment-tester": "/category/environment-meters",
  "/category/tachometer": "/category/tachometers",
  "/category/water-testing-meters": "/category/water-quality-meters",
  "/category/dft-coating-thickness-colorimeter-gloss-meter": "/category/coating-thickness-gauges",
  "/category/thickness-gages": "/category/thickness-gauges",
  "/category/force-gage": "/category/force-gauges",
  "/category/torque-tester": "/category/torque-testers",
  "/category/durometer": "/category/hardness-testers",
  "/category/distance-leveling-instruments": "/category/laser-distance-meters",
  "/category/automotive-diagnostic-meters": "/category/car-diagnostic-scanners",
  "/category/borescope": "/category/inspection-cameras",
  "/category/vernier-caliper": "/category/vernier-calipers",
  "/category/precision-micrometer": "/category/micrometers",
  "/category/dial-indicator": "/category/dial-indicators",
  "/category/depth-gauge": "/category/depth-gauges",
  "/category/bore-gauge": "/category/bore-gauges",
  "/category/pin-gauge-set": "/category/pin-gauges",
  "/category/pitch-radius-gauge": "/category/radius-and-pitch-gauges",
  "/category/welding-gauge": "/category/welding-gauges",
  "/category/spirit-levels-and-inclinometers": "/category/spirit-levels",
  "/category/magnetic-stand": "/category/magnetic-stands",
  "/category/inspection-mirror": "/category/inspection-mirrors",
  "/category/measuring-marking-tools": "/category/measuring-tapes-and-rulers",
  "/category/soldering-station": "/category/soldering-stations",
  "/category/soldering-iron": "/category/soldering-irons",
  "/category/soldering-bits": "/category/soldering-tips",
  "/category/hot-air-gun": "/category/hot-air-guns",
  "/category/solder-paste-flux": "/category/solder-paste-and-flux",
  "/category/solder-pot": "/category/solder-pots",
  "/category/esd-supplies": "/category/esd-products",
  "/category/ionizer": "/category/ionizers",
  "/category/precision-tweezer": "/category/tweezers",
  "/category/microscope-and-magnifier": "/category/microscopes-and-magnifiers",
  "/category/impact-socket": "/category/impact-sockets",
  "/category/wrenches-torque-tools": "/category/spanners-and-wrenches",
  "/category/pliers-cutters-strippers": "/category/pliers-and-cutters",
  "/category/screwdriver": "/category/screwdrivers",
  "/category/allen-key": "/category/allen-keys",
  "/category/hammer": "/category/hammers",
  "/category/tool-kit": "/category/tool-kits",
  "/category/tool-storage-organizer": "/category/tool-boxes",
  "/category/power-grinders": "/category/angle-grinders",
  "/category/electrical-screwdriver": "/category/electric-screwdrivers",
  "/category/power-cutters": "/category/cutters-and-saws",
  "/category/rotary-tool": "/category/rotary-tools",
  "/category/sander-polisher": "/category/sanders-and-polishers",
  "/category/planer": "/category/planers",
  "/category/glue-guns-and-adhesives": "/category/glue-guns",
  "/category/bosch-spare-parts": "/category/power-tool-spares",
  "/category/electrical-screwdriver-bits": "/category/screwdriver-bits",
  "/category/drilling-bits": "/category/drill-bits",
  "/category/holesaw": "/category/hole-saws",
  "/category/cutting-blades-accessories": "/category/cutting-blades",
  "/category/pneumatic-tools": "/category/air-tools",
  "/category/hydraulics-and-pneumatics": "/category/pneumatic-fittings",
  "/category/pressure-washer": "/category/pressure-washers",
  "/category/vacuum-cleaner": "/category/vacuum-cleaners",
  "/category/industrial-lubrication": "/category/lubricants",
  "/category/heat-shrink-sleeves": "/category/heat-shrink-tubes",
  "/category/terminals": "/category/terminals-and-lugs",
  "/category/heavy-duty-multi-pin-connectors": "/category/multi-pin-connectors",
  "/category/polyamide-rigid-flexible-conduits": "/category/conduits",
  "/category/power-extension": "/category/extension-boards",
  "/category/industrial-tape-dispensers": "/category/tapes",
  "/category/electrical": "/category/electrical-accessories",
  "/category/networking-av-cables": "/category/network-and-hdmi-cables",
  "/category/network-and-telecom-tools": "/category/network-tools",
  "/category/network-and-cable-tester": "/category/cable-testers",
  "/category/diy-learning-robot-kits": "/category/arduino-and-diy-kits",
  "/category/drone-kit": "/category/drone-parts",
  "/category/electronics": "/category/electronic-modules",
  "/category/battery": "/category/batteries",
  "/category/ac-axial-fan": "/category/cooling-fans",
  "/category/electrical-test-measurement": "/category/electrical-testers",
  "/category/electronics-lab-instruments": "/category/lab-instruments",
  "/category/industrial-environment-meters": "/category/measuring-instruments",
  "/category/precision-measuring-tools": "/category/measuring-tools",
  "/category/soldering-rework": "/category/soldering",
  "/category/power-tools-accessories": "/category/power-tools",
  "/category/cleaning-air-pneumatics": "/category/air-tools-and-cleaning",
  "/category/electrical-connectors-wiring": "/category/wiring-and-connectors",
  "/category/electronics-kits-components": "/category/electronics-and-diy",
  "/category/spanner-wrench": "/category/spanners-and-wrenches",
  "/category/outside-micrometer": "/category/micrometers",
  "/category/pressure-washer-accessories": "/category/pressure-washers",
  "/category/networking-and-a-v-connectors": "/category/network-and-hdmi-cables",
  "/category/computer-cables-and-connectors": "/category/network-and-hdmi-cables",
  "/category/rulers": "/category/measuring-tapes-and-rulers",
  "/category/leads-and-connectors": "/category/test-leads-and-probes",
  "/category/nut-driver": "/category",
  "/category/accessories": "/category",
  "/category/av-cables": "/category",
  // Existing product slug redirects
  "/product/yihua-878d-hot-air-rework-station-with-soldering-iron-yihua": "/product/yihua-878d-hot-air-rework-station-with-soldering-iron",
  "/product/fnirsi-dso152-mini-oscilloscope-kit": "/product/fnirsi-dso152-mini-oscilloscope",
  "/product/hantek-ape1111000-ac-power-source-1kva": "/product/hantek-ape11l1000-ac-power-source-1kva",
  "/product/siglent-sds804x-hd-4ch-70mhz-12bit-oscilloscope": "/product/rigol-dho804-oscilloscope-70-mhz-4-channels",
  "/product/mijjc-foam-lance-pro-14-connector": "/product/mjjc-foam-lance-pro-14-connector",
  "/product/htc-instruments-103-cth-hygro%20Thermometer": "/category/temperature-meter",
  "/product/htc-instruments-103-cth-hygro Thermometer": "/category/temperature-meter",

  // 7 Non-ASCII & Duplicate Product Slug Resolvers (Encoded + Decoded)
  "/product/htc-instruments-dm-830l-max-—-digital-multimeter": "/product/htc-instruments-dm-830l-digital-multimeter",
  "/product/htc-instruments-dm-830l-max-%E2%80%94-digital-multimeter": "/product/htc-instruments-dm-830l-digital-multimeter",
  "/product/htc-instruments-dm-830l-max-%e2%80%94-digital-multimeter": "/product/htc-instruments-dm-830l-digital-multimeter",
  "/product/twrobotics-4×4-matrix-keypad-membrane-switch-for-arduino-arm-and-other-mcu": "/product/twrobotics-4x4-matrix-keypad-membrane-switch-for-arduino-arm-and-other-mcu",
  "/product/twrobotics-4%C3%974-matrix-keypad-membrane-switch-for-arduino-arm-and-other-mcu": "/product/twrobotics-4x4-matrix-keypad-membrane-switch-for-arduino-arm-and-other-mcu",
  "/product/twrobotics-4%c3%974-matrix-keypad-membrane-switch-for-arduino-arm-and-other-mcu": "/product/twrobotics-4x4-matrix-keypad-membrane-switch-for-arduino-arm-and-other-mcu",
  "/product/twrobotics-4×4-matrix-16-keypad-keyboard-module-16-button-mcu": "/product/twrobotics-4x4-matrix-16-keypad-keyboard-module-16-button-mcu",
  "/product/twrobotics-4%C3%974-matrix-16-keypad-keyboard-module-16-button-mcu": "/product/twrobotics-4x4-matrix-16-keypad-keyboard-module-16-button-mcu",
  "/product/twrobotics-4%c3%974-matrix-16-keypad-keyboard-module-16-button-mcu": "/product/twrobotics-4x4-matrix-16-keypad-keyboard-module-16-button-mcu",
  "/product/ingersoll-rand-n4300dh-1”-air-impact-wrench": "/product/1-inch-d-handle-air-impact-wrench-4300-nm-ingersoll-rand-n4300dh",
  "/product/ingersoll-rand-n4300dh-1%E2%80%9D-air-impact-wrench": "/product/1-inch-d-handle-air-impact-wrench-4300-nm-ingersoll-rand-n4300dh",
  "/product/ingersoll-rand-n4300dh-1%e2%80%9d-air-impact-wrench": "/product/1-inch-d-handle-air-impact-wrench-4300-nm-ingersoll-rand-n4300dh",
  "/product/ingersoll-rand-n2500dh-1”-pneumatic-impact-wrench": "/product/1-inch-extended-anvil-air-impact-wrench-2500-nm-ingersoll-rand-n2500dh",
  "/product/ingersoll-rand-n2500dh-1%E2%80%9D-pneumatic-impact-wrench": "/product/1-inch-extended-anvil-air-impact-wrench-2500-nm-ingersoll-rand-n2500dh",
  "/product/ingersoll-rand-n2500dh-1%e2%80%9d-pneumatic-impact-wrench": "/product/1-inch-extended-anvil-air-impact-wrench-2500-nm-ingersoll-rand-n2500dh",
  "/product/ingersoll-rand-ec815-38”-pneumatic-compact-impact-wrench": "/product/3-8-inch-air-impact-wrench-815-nm-ingersoll-rand-ec815",
  "/product/ingersoll-rand-ec815-38%E2%80%9D-pneumatic-compact-impact-wrench": "/product/3-8-inch-air-impact-wrench-815-nm-ingersoll-rand-ec815",
  "/product/ingersoll-rand-ec815-38%e2%80%9d-pneumatic-compact-impact-wrench": "/product/3-8-inch-air-impact-wrench-815-nm-ingersoll-rand-ec815",
  "/product/ingersoll-rand-ec250-38″-air-impact-wrench": "/product/3-8-inch-compact-air-impact-wrench-250-nm-ingersoll-rand-ec250",
  "/product/ingersoll-rand-ec250-38%E2%80%B3-air-impact-wrench": "/product/3-8-inch-compact-air-impact-wrench-250-nm-ingersoll-rand-ec250",
  "/product/ingersoll-rand-ec250-38%e2%80%b3-air-impact-wrench": "/product/3-8-inch-compact-air-impact-wrench-250-nm-ingersoll-rand-ec250",

  // Polymak renamed slugs
  "/product/polymak-nylon-cable-tie-naturalwhite": "/product/polymak-nylon-cable-tie-naturalblack",
  "/product/polymak-nylon-cable-tie---naturalblack": "/product/polymak-nylon-cable-tie-naturalblack",

  // 308 single-hop normalizations
  "/product/crimping-tool-pcls-1-6": "/product/crimping-tool-pcls-16",
  "/product/owon-xdm1051-5-1-2-digits-bench-type-digital-multimeter": "/product/owon-xdm1051-5-12-digits-bench-type-digital-multimeter",

  // Function Generator delisted / legacy products
  "/product/uni-t-utg932e-function-arbitrary-waveform-generator": "/category/function-generator",
  "/product/uni-t-utg962e-function-arbitrary-waveform-generator": "/category/function-generator",
  "/product/uni-t-utg2062b-function-arbitrary-waveform-generator": "/category/function-generator",
  "/product/owon-dge3062-arbitrary-waveform-generator": "/category/function-generator",
  "/product/hantek-hdg3022b-arbitrary-waveform-generator": "/category/function-generator",
  "/product/uni-t-utg2122x-arbitrary-waveform-generator": "/category/function-generator",
  "/product/uni-t-utg9504t-arbitrary-waveform-generator": "/category/function-generator",
  "/product/owon-xdg3102-arbitrary-waveform-generator": "/category/function-generator",

  // Oscilloscope delisted / legacy products
  "/product/hantek-6022bl-pc-usb-oscilloscope-with-16-channel-logic-analyzer": "/category/oscilloscope",
  "/product/owon-rds1021-pen-type-pc-oscilloscope-25-mhz-1-channel": "/category/oscilloscope",
  "/product/hantek-1008c-8-channel-pc-usb-diagnostic-oscilloscope": "/category/oscilloscope",
  "/product/hantek-2c42-digital-storage-oscilloscope-handheld": "/category/oscilloscope",
  "/product/fnirsi-2c53p-touchscreen-handheld-dual-channel-digital-storage-oscilloscope": "/category/oscilloscope",
  "/product/owon-hds242-handheld-digital-oscilloscope-40-mhz-2-channel": "/category/oscilloscope",
  "/product/owon-hds2202s-handheld-digital-oscilloscope-200-mhz-2-channel-with-awg": "/category/oscilloscope",
  "/product/uni-t-utd2102cex-plus-digital-storage-oscilloscope-2-channel-100mhz": "/category/oscilloscope",
  "/product/owon-sds1202-digital-oscilloscope-200-mhz-2-channel": "/category/oscilloscope",

  // Bosch vs DeWalt blog delisted products -> Category Power Tools
  "/product/bosch-gsr-18v-65-cordless-drilldriver-brushless": "/category/power-tools",
  "/product/dewalt-dcd710d2-10mm-cordless-drill-driver-108v": "/category/power-tools",
  "/product/dewalt-dcd771-18v-max-cordless-lithium-ion-12-inch-compact-drill-driver-bare-tool": "/category/power-tools",
  "/product/dewalt-dcd996p2-18v-50ah-li-ion-xr-brushless": "/category/power-tools",
  "/product/dewalt-impact-drill-dwd024": "/category/power-tools",
  "/product/dewalt-dcd700c2-in-12v-10mm-xr-li-ion-cordless-impact-drill-driver": "/category/power-tools",
  "/product/dewalt-dcd776c2-18v-lithium-ion-13mm-hammer-drilldriver": "/category/power-tools",
  "/product/dewalt-rotary-drill-machine-dwd014": "/category/power-tools",
  "/product/dewalt-d25032k-rotary-hammer-drill-22-mm": "/category/power-tools",
  "/product/dewalt-d25033k-rotary-hammer-drill-22-mm": "/category/power-tools",
  "/product/dewalt-d25143k-rotary-hammer-drill-28-mm": "/category/power-tools",
  "/product/dewalt-d25133k-rotary-hammer-drill-26-mm": "/category/power-tools",
  "/product/dewalt-d25333k-rotary-hammer-drill-30-mm": "/category/power-tools",
  "/product/dewalt-d25580k-5kg-hex-demolition-hammer": "/category/power-tools",
  "/product/dewalt-d25501k-40mm-sds-max-combi-hammer": "/category/power-tools",
  "/product/dewalt-d25601k-45mm-sds-max-combi-hammer": "/category/power-tools",
  "/product/dewalt-dcf887-replacement-impact-driver-anvil-assembly": "/category/power-tools",
  "/product/dewalt-dwe4887n-die-grinder": "/category/power-tools",
  "/product/dewalt-dwe4887n": "/category/power-tools",
  "/dewalt-dwe4887n-die-grinder": "/category/power-tools",

  // Deleted products with search demand / backlinks (Fix 3a)
  "/product/insize-1115-150-waterproof-digital-calipers": "/category/vernier-caliper",
  "/product/insize-1115-150": "/category/vernier-caliper",
  "/product/bakon-bk260-pre-filter": "/product/bakon-bk260-bk262-pre-filter",
  "/product/bakon-bk260-mid-filter": "/product/bakon-bk260-bk262-mid-filter",
  "/product/uni-t-utd2052cex-plus": "/product/uni-t-utd2052cex-digital-oscilloscope-50mhz-2-channel",
  "/product/aneng-618c": "/category/multimeter",

  // Malformed / stray nav fragments leaking as URLs (Fix 3b)
  "/deals": "/products",
  "/offers": "/products",
  "/brand/quick": "/category/soldering-station",
  "/brand/dewalt": "/category/power-tools",
  "/request-quote": "/bulk-order",
  "/0-600mm": "/category/vernier-caliper",
  "/0-1000mm": "/category/vernier-caliper",
  "/s": "/",
  "/&": "/",
  "/%26": "/",

  // Uncataloged category slugs referenced in content
  "/category/flux": "/category/solder-wire",
  "/category/general": "/category/soldering-stations",
  "/category/networking-and-av-connectors": "/category/connectors",
  "/category/buying-guide": "/blog",
  "/category/testing-measuring-instruments": "/category/multimeters",
  "/category/electrical-tools": "/category/power-tools",
  "/category/industrial-insights": "/blog",
  "/category/air-blowers": "/category/air-blower",
  "/category/sound-meter-lux-meter": "/category/sound-meter",

  // Cloudflare email protection stub
  "/cdn-cgi/l/email-protection": "/contact",
};

/**
 * Resolves a product slug for sitemap generation.
 * If the slug is redirected to another product, returns the target slug.
 * If the slug is redirected away (e.g. to category or blog) or is invalid/ObjectId, returns action: "drop".
 */
export function resolveSitemapProductSlug(slug: string): { action: "keep" | "replace" | "drop"; targetSlug?: string } {
  if (!slug || typeof slug !== "string") {
    return { action: "drop" };
  }
  const clean = slug.trim();
  // Drop raw ObjectId slugs (24-hex characters) from sitemaps (Fix 2)
  if (/^[0-9a-fA-F]{24}$/.test(clean)) {
    return { action: "drop" };
  }
  // Drop if slug contains path traversal, query params or encoded fragments
  if (clean.includes("/") || clean.includes("?") || clean.includes("&") || clean.includes("..")) {
    return { action: "drop" };
  }
  const path = `/product/${clean}`;
  const target = REDIRECT_MAP[path];
  if (!target) {
    return { action: "keep" };
  }
  if (target.startsWith("/product/")) {
    const cleanTargetSlug = target.slice(9).replace(/\/+$/, "");
    return { action: "replace", targetSlug: cleanTargetSlug };
  }
  return { action: "drop" };
}
