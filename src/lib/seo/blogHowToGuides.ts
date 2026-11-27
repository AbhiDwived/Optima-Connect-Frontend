export interface HowToStepData {
  name: string;
  text: string;
  image?: string;
}

export interface BlogHowToGuide {
  name: string;
  description: string;
  steps: HowToStepData[];
}

export const BLOG_HOW_TO_GUIDES: Record<string, BlogHowToGuide> = {
  "air-blower-machine-buying-guide": {
    name: "How to Choose an Air Blower Machine in India: 7-Step Selection Guide",
    description:
      "A technical, step-by-step checklist for selecting the right corded electric or cordless air blower for electrical panels, workshop dust extraction, and industrial maintenance.",
    steps: [
      {
        name: "Check Airflow Rate (m³/min or CFM)",
        text: "Airflow represents the total volume of air displaced per minute. For cleaning control panels and workbenches, compare standard units: 1 m³/min equals 60 m³/h or approx 35.3 CFM. Models like the Bosch GBL 82-270 move up to 4.5 m³/min for heavy-duty clearing.",
      },
      {
        name: "Evaluate Motor Power and Impeller Efficiency",
        text: "Wattage indicates electrical power consumption rather than air volume. Efficient 550W–650W motors deliver ample airflow for electronics and distribution panels, while 800W+ models suit carpentry shops and machinery bays.",
      },
      {
        name: "Assess Air Speed and Static Pressure",
        text: "Dust packed tightly between circuit components and heat sink fins requires high velocity (m/s) and pressure (kPa). A tapered rubber nozzle concentrates the air stream for deep penetration.",
      },
      {
        name: "Determine Speed Control Requirements",
        text: "Select variable-speed blowers when working near delicate circuit boards and small jumper wires to avoid component damage. Single-speed blowers are best reserved for structural and floor cleaning.",
      },
      {
        name: "Decide Between Corded Electric vs Cordless Battery Power",
        text: "Corded blowers provide continuous, unlimited runtime near power points at a lower initial cost. Cordless 18V blowers deliver mobility across high cable trays, roofs, and outdoor installations.",
      },
      {
        name: "Consider Tool Weight and Ergonomic Balance",
        text: "Handheld blowers range from 1.1 kg to 1.8 kg. A rubberised grip and low-vibration housing prevent wrist fatigue during lengthy panel maintenance shifts.",
      },
      {
        name: "Check Suction Capability and Dust Bag Accessories",
        text: "Choose a dual-function blower with a suction port and dust collection bag when working in cleanrooms or food-processing zones where blowing dust into the surrounding air is prohibited.",
      },
    ],
  },

  "clamp-meter-buying-guide-india": {
    name: "How to Choose a Clamp Meter in India: 8-Step Selection Guide",
    description:
      "A comprehensive checklist for selecting an industrial digital clamp meter based on current type, True RMS accuracy, CAT safety ratings, and jaw dimensions.",
    steps: [
      {
        name: "Decide Between AC-Only vs AC/DC Current Measurement",
        text: "Standard AC clamp meters suit regular building wiring and AC motors. For solar PV installations, battery storage, UPS DC links, and automotive diagnostics, always choose an AC/DC Hall-effect meter.",
      },
      {
        name: "Select Current Range and Low-End Resolution",
        text: "Ensure the maximum current range covers your highest expected load (400A–600A for commercial buildings, 1000A+ for main incomers), and confirm low-range sensitivity (0.01A) for control circuits.",
      },
      {
        name: "Insist on True RMS (TRMS) Measurement",
        text: "True RMS meters measure non-sinusoidal waveforms accurately on electronic and variable-frequency drive (VFD) loads where average-responding meters can be up to 40% inaccurate.",
      },
      {
        name: "Verify Jaw Opening Dimension",
        text: "Measure the outer diameter of the largest conductors: 28–34 mm covers standard building wiring, 50–65 mm fits main busbars, and flexible coils handle tight, crowded enclosures.",
      },
      {
        name: "Confirm IEC 61010 CAT III / CAT IV Safety Ratings",
        text: "For 415V three-phase industrial distribution panels, always select at least CAT III 600V or CAT IV 300V to protect the technician against high-voltage transient spikes and arc flash hazards.",
      },
      {
        name: "Check Display Counts and Low Ranges",
        text: "A 4000 or 6000-count digital display provides an additional digit of resolution, which is vital when balancing three-phase loads or detecting subtle circuit leakage.",
      },
      {
        name: "Evaluate Advanced Troubleshooting Functions",
        text: "Consider features that save field time: motor inrush current capture, low-pass filtering (LPF) for inverter drives, built-in non-contact voltage (NCV) detection, and thermocouple temperature inputs.",
      },
      {
        name: "Review Warranty, Calibration Support, and GST Invoicing",
        text: "Verify the manufacturer warranty period, availability of NABL-traceable calibration certificates for ISO audits, and ensure purchase comes with an official GST invoice for input tax credit.",
      },
    ],
  },

  "soldering-station-vs-soldering-iron": {
    name: "How to Choose Between a Soldering Station and Soldering Iron: 8-Step Checklist",
    description:
      "Step-by-step technical guide to evaluate thermal stability, tip cartridge systems, ESD safety, and wattage when buying soldering equipment.",
    steps: [
      {
        name: "Match Wattage to Your Typical Solder Joints",
        text: "40W–60W is optimal for small electronic components, mobile repairs, and Arduino kits. 80W–150W high-frequency units are necessary for heavy ground planes, thick copper terminals, and lead-free alloys.",
      },
      {
        name: "Check Operating Temperature Range and Thermal Stability",
        text: "Look for adjustable temperature between 200°C and 450°C with closed-loop PID control maintaining thermal stability within ±2°C to avoid cold solder joints.",
      },
      {
        name: "Choose the Right Tip Cartridge System",
        text: "Standard 900M series tips are inexpensive and widely available. Modern integrated heating element cartridges (T12, C210, C245) heat in 6–8 seconds and provide superior thermal recovery.",
      },
      {
        name: "Verify Digital Display and Temperature Lock Controls",
        text: "A clear digital readout, calibration offset, and temperature password lock prevent operators from accidentally overheating sensitive components on production lines.",
      },
      {
        name: "Ensure Certified ESD-Safe Grounding Protection",
        text: "For smartphone, laptop, and IC repair, an ESD-safe grounded handpiece with <2mV tip-to-ground potential is mandatory to avoid frying electrostatic-sensitive chips.",
      },
      {
        name: "Look for Automatic Sleep and Standby Power Features",
        text: "Auto-sleep and rapid wake-up reduce tip temperature when the iron sits in the holder, drastically slowing tip oxidation and doubling tip lifespan.",
      },
      {
        name: "Assess Hot Air SMD Rework Requirements",
        text: "If you regularly replace surface-mount QFP, SOP, or BGA chips, choose a 2-in-1 combo unit with an integrated hot air blower and soldering iron to save bench space.",
      },
      {
        name: "Confirm Controller Warranty and Business GST Invoice",
        text: "Verify warranty coverage on the central heating controller and power transformer, and obtain a valid GST invoice to claim input tax credit for your business.",
      },
    ],
  },

  "best-multimeter-in-india-buying-guide": {
    name: "How to Choose a Multimeter in India: 6-Step Selection Guide",
    description:
      "A practical selection guide for electricians and technicians evaluating digital multimeters for accuracy, safety ratings, and durability.",
    steps: [
      {
        name: "Identify Required Measurement Parameters",
        text: "Ensure the meter handles your core parameters: AC/DC voltage, AC/DC current, resistance, continuity, capacitance, frequency, and duty cycle.",
      },
      {
        name: "Insist on True RMS (TRMS) for Modern Electronics",
        text: "Non-linear electronic loads create distorted waveforms. A True RMS multimeter measures the actual heating value accurately, unlike average-responding meters.",
      },
      {
        name: "Select Auto-Ranging for Efficient Testing",
        text: "Auto-ranging multimeters automatically select the best scale, speeding up field diagnostics and reducing user errors.",
      },
      {
        name: "Check IEC CAT Safety Ratings and Fuse Protection",
        text: "Ensure the multimeter is rated at least CAT III 600V for commercial distribution panels and features high-rupture-capacity (HRC) ceramic fuses to prevent arc blast.",
      },
      {
        name: "Evaluate Display Resolution and Backlight",
        text: "Opt for a 4000 to 6000-count backlit display with a fast analog bar graph for viewing rapid voltage fluctuations and working in dimly lit electrical panels.",
      },
      {
        name: "Choose Reputable Brands with Verified Calibration",
        text: "Rely on trusted brands like UNI-T, HTC Instruments, and Fluke that offer factory calibration certificates and robust drop-proof rubber holsters.",
      },
    ],
  },
};

