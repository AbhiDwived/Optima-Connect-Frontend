export interface RelatedLinkItem {
  name: string;
  href: string;
  sublabel: string;
  image: string;
  type?: "category" | "brand";
}

export interface RelatedLinksConfig {
  title: string;
  links: RelatedLinkItem[];
}

export const PER_PAGE_RELATED_LINKS: Record<string, RelatedLinksConfig> = {
  // 1. Clamp Meter → Multimeter, Electrical Tester, Thermal Imager, Insulation Tester
  "clamp-meter": {
    title: "Related Electrical Testing Equipment",
    links: [
      {
        name: "Multimeter",
        href: "/category/multimeter",
        sublabel: "True RMS & Benchtop",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/ee4cf1c8-90c8-4d64-8584-0eddb3fdfae0.webp",
        type: "category",
      },
      {
        name: "Electrical Tester",
        href: "/category/electrical-tester",
        sublabel: "Voltage & Continuity",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064921356-electrical-tester.png",
        type: "category",
      },
      {
        name: "Thermal Imager",
        href: "/category/thermal-imager",
        sublabel: "Infrared Thermography",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1d974173-b466-4fcd-8f01-a22c2497727e.webp",
        type: "category",
      },
      {
        name: "Insulation Tester",
        href: "/category/insulation-tester",
        sublabel: "Megohmmeters & 1kV-5kV",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064941930-insulation-tester.jpg",
        type: "category",
      },
    ],
  },

  // 2. Thermal Imager → Clamp Meter, Electrical Tester, Borescope, /brand/flir, /brand/uni-t
  "thermal-imager": {
    title: "Related Inspection Equipment & Thermal Brands",
    links: [
      {
        name: "Clamp Meter",
        href: "/category/clamp-meter",
        sublabel: "Current & Voltage Testers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/5efc78c5-e35b-4400-a035-80822bae5735.webp",
        type: "category",
      },
      {
        name: "Electrical Tester",
        href: "/category/electrical-tester",
        sublabel: "Voltage & RCD Testers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064921356-electrical-tester.png",
        type: "category",
      },
      {
        name: "Borescope",
        href: "/category/borescope",
        sublabel: "Inspection Cameras",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/348599d1-64b8-4853-9143-3fc2c34e0caf.webp",
        type: "category",
      },
      {
        name: "FLIR",
        href: "/brand/flir",
        sublabel: "Thermal Imaging Leader",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/1775065027933-flir.webp",
        type: "brand",
      },
      {
        name: "UNI-T",
        href: "/brand/uni-t",
        sublabel: "Test & Thermal Instruments",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/1775065090723-uni-t.jpg",
        type: "brand",
      },
    ],
  },

  // 3. Multimeter → Clamp Meter, Electrical Tester, Oscilloscope, /brand/fluke
  multimeter: {
    title: "Related Electrical Testing Instruments",
    links: [
      {
        name: "Clamp Meter",
        href: "/category/clamp-meter",
        sublabel: "AC/DC Current Clamps",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/5efc78c5-e35b-4400-a035-80822bae5735.webp",
        type: "category",
      },
      {
        name: "Electrical Tester",
        href: "/category/electrical-tester",
        sublabel: "Voltage & Continuity",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064921356-electrical-tester.png",
        type: "category",
      },
      {
        name: "Oscilloscope",
        href: "/category/oscilloscope",
        sublabel: "Digital Storage Scopes",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064956363-oscilloscope.jpg",
        type: "category",
      },
      {
        name: "Fluke",
        href: "/brand/fluke",
        sublabel: "Industrial Test Tools",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/a72c92e8-0fd2-4cf5-be86-85bec2795947.webp",
        type: "brand",
      },
    ],
  },

  // 4. Electrical Tester → Multimeter, Clamp Meter, Insulation Tester, /brand/megger
  "electrical-tester": {
    title: "Related Electrical Testing & Safety Instruments",
    links: [
      {
        name: "Multimeter",
        href: "/category/multimeter",
        sublabel: "Digital Multimeters",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/ee4cf1c8-90c8-4d64-8584-0eddb3fdfae0.webp",
        type: "category",
      },
      {
        name: "Clamp Meter",
        href: "/category/clamp-meter",
        sublabel: "Current & Voltage Testers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/5efc78c5-e35b-4400-a035-80822bae5735.webp",
        type: "category",
      },
      {
        name: "Insulation Tester",
        href: "/category/insulation-tester",
        sublabel: "Megohmmeter & HV Testers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064941930-insulation-tester.jpg",
        type: "category",
      },
      {
        name: "Megger",
        href: "/brand/megger",
        sublabel: "Electrical Test Equipment",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/1775065053953-megger.png",
        type: "brand",
      },
    ],
  },

  // 5. Abrasives → Power Tools, Power Grinders, Cutting Blades & Accessories, /brand/polymak
  abrasives: {
    title: "Related Cutting, Grinding & Power Tools",
    links: [
      {
        name: "Power Tools",
        href: "/category/power-tools",
        sublabel: "Corded & Cordless Equipment",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/bc36f3f6-5fd3-4b86-b08a-ac1752c373f8.webp",
        type: "category",
      },
      {
        name: "Power Grinders",
        href: "/category/power-grinders",
        sublabel: "Angle & Die Grinders",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/8d1242cb-7246-4eb4-8718-4fb70f1c7178.webp",
        type: "category",
      },
      {
        name: "Cutting Blades & Accessories",
        href: "/category/cutting-blades-accessories",
        sublabel: "Diamond & Cut-off Wheels",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064904324-cutting-blades-accessories.jpg",
        type: "category",
      },
      {
        name: "Polymak",
        href: "/brand/polymak",
        sublabel: "Abrasives & Cutting Wheels",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/f57be5f3-c823-4fa2-a051-b6c69abe0c4b.webp",
        type: "brand",
      },
    ],
  },

  // 6. Power Tools → Abrasives, Drill Machines, Power Grinders, Bosch Spare Parts, /brand/polymak
  "power-tools": {
    title: "Related Power Tools, Abrasives & Spares",
    links: [
      {
        name: "Abrasives",
        href: "/category/abrasives",
        sublabel: "Cutting & Grinding Discs",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/2939e3fd-ee19-4b96-af08-38dc56c69d85.webp",
        type: "category",
      },
      {
        name: "Drill Machines",
        href: "/category/drill-machines",
        sublabel: "Rotary & Impact Drills",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/b330ebef-144e-42b1-b45d-85df5bb9d7ae.webp",
        type: "category",
      },
      {
        name: "Power Grinders",
        href: "/category/power-grinders",
        sublabel: "Angle & Die Grinders",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/8d1242cb-7246-4eb4-8718-4fb70f1c7178.webp",
        type: "category",
      },
      {
        name: "Bosch Spare Parts",
        href: "/category/bosch-spare-parts",
        sublabel: "Genuine Tool Spare Parts",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/7e202e64-cab7-4f4f-bb6c-bc8c90327419.webp",
        type: "category",
      },
      {
        name: "Polymak",
        href: "/brand/polymak",
        sublabel: "Power Tools & Grinders",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/f57be5f3-c823-4fa2-a051-b6c69abe0c4b.webp",
        type: "brand",
      },
    ],
  },

  // 7. Crimping Tools → Terminals, Cable Glands, Wire Connectors, Heavy Duty Multi-Pin Connectors
  "crimping-tools": {
    title: "Related Wiring, Termination & Connector Tools",
    links: [
      {
        name: "Terminals",
        href: "/category/terminals",
        sublabel: "Ring, Fork & Pin Lugs",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/81faa26c-50f2-41a9-bbe4-e4a69c0d956b.webp",
        type: "category",
      },
      {
        name: "Cable Glands",
        href: "/category/cable-glands",
        sublabel: "IP68 Weatherproof Glands",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/38274961-db6f-4fc6-bafc-6bff0a5d30bc.webp",
        type: "category",
      },
      {
        name: "Wire Connectors",
        href: "/category/wire-connectors",
        sublabel: "Lever Clamp & Quick Splice",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1415da4e-e190-42fd-b6ac-c3f62ddfbfbb.webp",
        type: "category",
      },
      {
        name: "Heavy Duty Connectors",
        href: "/category/heavy-duty-multi-pin-connectors",
        sublabel: "Multi-Pin Industrial Plugs",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1767286669330-eervh6dc5uf.png",
        type: "category",
      },
      {
        name: "Jainson",
        href: "/brand/jainson",
        sublabel: "Crimping Tools & Lugs",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/28d4b0cb-1916-4aee-add9-b8b7ae194d69.webp",
        type: "brand",
      },
    ],
  },

  // 7b. Hot Air Gun → Soldering Station, Solder Wire, Precision Tweezers, Power Tools
  "hot-air-gun": {
    title: "Related Soldering, Rework & Thermal Equipment",
    links: [
      {
        name: "Soldering Station",
        href: "/category/soldering-station",
        sublabel: "Digital Temperature Stations",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/70bfcb81-3875-4636-b705-738780978f22.webp",
        type: "category",
      },
      {
        name: "Solder Wire",
        href: "/category/solder-wire",
        sublabel: "60/40 & Lead-Free Rolls",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/6629f8ef-8523-4ee3-be59-ba5f95ac129b.webp",
        type: "category",
      },
      {
        name: "Precision Tweezers",
        href: "/category/precision-tweezer",
        sublabel: "ESD Anti-Static Tweezers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064972832-precision-tweezer.jpg",
        type: "category",
      },
      {
        name: "Power Tools",
        href: "/category/power-tools",
        sublabel: "Industrial Equipment",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/bc36f3f6-5fd3-4b86-b08a-ac1752c373f8.webp",
        type: "category",
      },
    ],
  },

  // 7c. Solder Wire → Soldering Station, Hot Air Gun, Precision Tweezers, Soldering Iron
  "solder-wire": {
    title: "Related Soldering Equipment & Consumables",
    links: [
      {
        name: "Soldering Station",
        href: "/category/soldering-station",
        sublabel: "Microprocessor Stations",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/70bfcb81-3875-4636-b705-738780978f22.webp",
        type: "category",
      },
      {
        name: "Hot Air Gun",
        href: "/category/hot-air-gun",
        sublabel: "Heat Guns & SMD Rework",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064935589-hot-air-gun.png",
        type: "category",
      },
      {
        name: "Precision Tweezers",
        href: "/category/precision-tweezer",
        sublabel: "SMD & Fine Tip Tweezers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064972832-precision-tweezer.jpg",
        type: "category",
      },
      {
        name: "Soldering Iron",
        href: "/category/soldering-iron",
        sublabel: "Corded Hand Irons",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064966956-soldering-iron.jpg",
        type: "category",
      },
    ],
  },

  // 7d. Soldering Station → Hot Air Gun, Solder Wire, Precision Tweezers, Soldering Iron
  "soldering-station": {
    title: "Related Soldering, Desoldering & SMD Rework",
    links: [
      {
        name: "Hot Air Gun",
        href: "/category/hot-air-gun",
        sublabel: "SMD Heat Guns & Blowers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064935589-hot-air-gun.png",
        type: "category",
      },
      {
        name: "Solder Wire",
        href: "/category/solder-wire",
        sublabel: "Rosin Core Solder & Wire",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/6629f8ef-8523-4ee3-be59-ba5f95ac129b.webp",
        type: "category",
      },
      {
        name: "Precision Tweezers",
        href: "/category/precision-tweezer",
        sublabel: "Anti-Magnetic ESD Tweezers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064972832-precision-tweezer.jpg",
        type: "category",
      },
      {
        name: "Soldering Iron",
        href: "/category/soldering-iron",
        sublabel: "25W to 200W Irons",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064966956-soldering-iron.jpg",
        type: "category",
      },
    ],
  },

  // 7e. Precision Tweezers → Soldering Station, Solder Wire, Hot Air Gun
  "precision-tweezer": {
    title: "Related Electronics Assembly & Soldering Tools",
    links: [
      {
        name: "Soldering Station",
        href: "/category/soldering-station",
        sublabel: "Rework Stations",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/70bfcb81-3875-4636-b705-738780978f22.webp",
        type: "category",
      },
      {
        name: "Solder Wire",
        href: "/category/solder-wire",
        sublabel: "Soldering Wire & Rods",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/6629f8ef-8523-4ee3-be59-ba5f95ac129b.webp",
        type: "category",
      },
      {
        name: "Hot Air Gun",
        href: "/category/hot-air-gun",
        sublabel: "Hot Air Heat Guns",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064935589-hot-air-gun.png",
        type: "category",
      },
    ],
  },

  // 7f. Vernier Caliper → Precision Micrometer, Depth Gauge, Dial Indicator
  "vernier-caliper": {
    title: "Related Precision Dimensional Measuring Instruments",
    links: [
      {
        name: "Precision Micrometer",
        href: "/category/precision-micrometer",
        sublabel: "Outside & Blade Micrometers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/46851c5a-848d-49d5-86fd-f5bc2b9ec55a.webp",
        type: "category",
      },
      {
        name: "Depth Gauge",
        href: "/category/depth-gauge",
        sublabel: "Tire & Bore Depth Gauges",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064906699-depth-gauge.jpg",
        type: "category",
      },
      {
        name: "Dial Indicator",
        href: "/category/dial-indicator",
        sublabel: "Plunger & Lever Indicators",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064909703-dial-indicator.jpg",
        type: "category",
      },
    ],
  },

  // 7g. Precision Micrometer → Vernier Caliper, Depth Gauge, Dial Indicator
  "precision-micrometer": {
    title: "Related Metrology & Caliper Instruments",
    links: [
      {
        name: "Vernier Caliper",
        href: "/category/vernier-caliper",
        sublabel: "Digital & Dial Calipers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/912a39ca-a57d-43fe-a76b-8800fd9b01a2.webp",
        type: "category",
      },
      {
        name: "Depth Gauge",
        href: "/category/depth-gauge",
        sublabel: "Digital Depth Gauges",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064906699-depth-gauge.jpg",
        type: "category",
      },
      {
        name: "Dial Indicator",
        href: "/category/dial-indicator",
        sublabel: "0.01mm Test Indicators",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064909703-dial-indicator.jpg",
        type: "category",
      },
    ],
  },

  // 7h. Depth Gauge → Vernier Caliper, Precision Micrometer, Dial Indicator
  "depth-gauge": {
    title: "Related Metrology & Precision Measuring Tools",
    links: [
      {
        name: "Vernier Caliper",
        href: "/category/vernier-caliper",
        sublabel: "150mm & 300mm Calipers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/912a39ca-a57d-43fe-a76b-8800fd9b01a2.webp",
        type: "category",
      },
      {
        name: "Precision Micrometer",
        href: "/category/precision-micrometer",
        sublabel: "0.001mm External Micrometers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/46851c5a-848d-49d5-86fd-f5bc2b9ec55a.webp",
        type: "category",
      },
      {
        name: "Dial Indicator",
        href: "/category/dial-indicator",
        sublabel: "Measurement Gauges",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064909703-dial-indicator.jpg",
        type: "category",
      },
    ],
  },

  // 7i. Electrical Screwdriver Bits → Electrical Screwdriver, Power Tools, Sockets
  "electrical-screwdriver-bits": {
    title: "Related Fastening Tools & Power Driver Equipment",
    links: [
      {
        name: "Electrical Screwdriver",
        href: "/category/electrical-screwdriver",
        sublabel: "Semi & Fully Automatic",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/4f879ef0-cff9-4089-9741-61876887669d.webp",
        type: "category",
      },
      {
        name: "Power Tools",
        href: "/category/power-tools",
        sublabel: "Drill Machines & Drivers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/bc36f3f6-5fd3-4b86-b08a-ac1752c373f8.webp",
        type: "category",
      },
      {
        name: "Sockets",
        href: "/category/sockets",
        sublabel: "Hex & Impact Sockets",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064982185-sockets.jpg",
        type: "category",
      },
    ],
  },

  // 7j. Electrical Screwdriver → Electrical Screwdriver Bits, Power Tools, Sockets
  "electrical-screwdriver": {
    title: "Related Fastening Drivers & Screwdriver Bits",
    links: [
      {
        name: "Screwdriver Bits",
        href: "/category/electrical-screwdriver-bits",
        sublabel: "Magnetic PH2 & S2 Bits",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064920071-electrical-screwdriver-bits.jpg",
        type: "category",
      },
      {
        name: "Power Tools",
        href: "/category/power-tools",
        sublabel: "Cordless & Electric Tools",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/bc36f3f6-5fd3-4b86-b08a-ac1752c373f8.webp",
        type: "category",
      },
      {
        name: "Sockets",
        href: "/category/sockets",
        sublabel: "Drive Bits & Sockets",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064982185-sockets.jpg",
        type: "category",
      },
    ],
  },

  // 7k. Terminals → Crimping Tools, Wire Connectors, Cable Glands
  terminals: {
    title: "Related Wiring Termination & Crimping Hardware",
    links: [
      {
        name: "Crimping Tools",
        href: "/category/crimping-tools",
        sublabel: "Lug & Terminal Crimpers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1767286669330-eervh6dc5uf.png",
        type: "category",
      },
      {
        name: "Wire Connectors",
        href: "/category/wire-connectors",
        sublabel: "Push-In Terminal Blocks",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1415da4e-e190-42fd-b6ac-c3f62ddfbfbb.webp",
        type: "category",
      },
      {
        name: "Cable Glands",
        href: "/category/cable-glands",
        sublabel: "Nylon & Brass Glands",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/38274961-db6f-4fc6-bafc-6bff0a5d30bc.webp",
        type: "category",
      },
    ],
  },

  // 7l. Cable Glands → Crimping Tools, Terminals, Wire Connectors
  "cable-glands": {
    title: "Related Panel Enclosure & Wiring Accessories",
    links: [
      {
        name: "Crimping Tools",
        href: "/category/crimping-tools",
        sublabel: "Ratchet Wire Crimpers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1767286669330-eervh6dc5uf.png",
        type: "category",
      },
      {
        name: "Terminals",
        href: "/category/terminals",
        sublabel: "Ring, Fork & Bootlace Lugs",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/81faa26c-50f2-41a9-bbe4-e4a69c0d956b.webp",
        type: "category",
      },
      {
        name: "Wire Connectors",
        href: "/category/wire-connectors",
        sublabel: "Quick Splice Connectors",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1415da4e-e190-42fd-b6ac-c3f62ddfbfbb.webp",
        type: "category",
      },
    ],
  },

  // 7m. Wire Connectors → Crimping Tools, Terminals, Heavy Duty Connectors
  "wire-connectors": {
    title: "Related Wire Joint & Termination Equipment",
    links: [
      {
        name: "Crimping Tools",
        href: "/category/crimping-tools",
        sublabel: "Cable Lug Crimpers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1767286669330-eervh6dc5uf.png",
        type: "category",
      },
      {
        name: "Terminals",
        href: "/category/terminals",
        sublabel: "Insulated Pin & Fork Lugs",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/81faa26c-50f2-41a9-bbe4-e4a69c0d956b.webp",
        type: "category",
      },
      {
        name: "Cable Glands",
        href: "/category/cable-glands",
        sublabel: "IP68 Cable Strain Relief",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/38274961-db6f-4fc6-bafc-6bff0a5d30bc.webp",
        type: "category",
      },
    ],
  },

  // 8. Bosch Spare Parts → Power Tools, Drill Machines, /brand/bosch
  "bosch-spare-parts": {
    title: "Related Power Tools & Bosch Equipment",
    links: [
      {
        name: "Power Tools",
        href: "/category/power-tools",
        sublabel: "Drills, Grinders & Saws",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/bc36f3f6-5fd3-4b86-b08a-ac1752c373f8.webp",
        type: "category",
      },
      {
        name: "Drill Machines",
        href: "/category/drill-machines",
        sublabel: "Rotary & Impact Drills",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/b330ebef-144e-42b1-b45d-85df5bb9d7ae.webp",
        type: "category",
      },
      {
        name: "Bosch",
        href: "/brand/bosch",
        sublabel: "Genuine Bosch Tools & Kits",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/1775065020988-bosch.png",
        type: "brand",
      },
    ],
  },

  // 9. /brand/polymak → Abrasives, Power Tools, Power Grinders, Cutting Blades & Accessories
  polymak: {
    title: "Related Categories for Polymak",
    links: [
      {
        name: "Industrial Abrasives",
        href: "/category/abrasives",
        sublabel: "Grinding Discs & Wheels",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/2939e3fd-ee19-4b96-af08-38dc56c69d85.webp",
        type: "category",
      },
      {
        name: "Power Tools",
        href: "/category/power-tools",
        sublabel: "Grinders, Cutters & Drills",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/bc36f3f6-5fd3-4b86-b08a-ac1752c373f8.webp",
        type: "category",
      },
      {
        name: "Power Grinders",
        href: "/category/power-grinders",
        sublabel: "Angle & Die Grinders",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/8d1242cb-7246-4eb4-8718-4fb70f1c7178.webp",
        type: "category",
      },
      {
        name: "Cutting Blades & Accessories",
        href: "/category/cutting-blades-accessories",
        sublabel: "Diamond & Cut-off Blades",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064904324-cutting-blades-accessories.jpg",
        type: "category",
      },
    ],
  },

  // 10. /brand/bosch → Bosch Spare Parts, Power Tools, Drill Machines, Power Grinders
  bosch: {
    title: "Related Categories & Spares for Bosch",
    links: [
      {
        name: "Bosch Spare Parts",
        href: "/category/bosch-spare-parts",
        sublabel: "Genuine Replacement Spares",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/7e202e64-cab7-4f4f-bb6c-bc8c90327419.webp",
        type: "category",
      },
      {
        name: "Power Tools",
        href: "/category/power-tools",
        sublabel: "Industrial Heavy-Duty Tools",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/bc36f3f6-5fd3-4b86-b08a-ac1752c373f8.webp",
        type: "category",
      },
      {
        name: "Drill Machines",
        href: "/category/drill-machines",
        sublabel: "Rotary & Impact Drills",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/b330ebef-144e-42b1-b45d-85df5bb9d7ae.webp",
        type: "category",
      },
      {
        name: "Power Grinders",
        href: "/category/power-grinders",
        sublabel: "Angle & Die Grinders",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/8d1242cb-7246-4eb4-8718-4fb70f1c7178.webp",
        type: "category",
      },
    ],
  },

  // 11. Drill Machines → Power Tools, Bosch Spare Parts, Cutting Blades & Accessories, /brand/bosch
  "drill-machines": {
    title: "Related Power Tools, Accessories & Spares",
    links: [
      {
        name: "Power Tools",
        href: "/category/power-tools",
        sublabel: "Industrial Workshop Tools",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/bc36f3f6-5fd3-4b86-b08a-ac1752c373f8.webp",
        type: "category",
      },
      {
        name: "Bosch Spare Parts",
        href: "/category/bosch-spare-parts",
        sublabel: "Armatures, Brushes & Gears",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/7e202e64-cab7-4f4f-bb6c-bc8c90327419.webp",
        type: "category",
      },
      {
        name: "Cutting Blades & Accessories",
        href: "/category/cutting-blades-accessories",
        sublabel: "Hole Saws & Drill Bits",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064904324-cutting-blades-accessories.jpg",
        type: "category",
      },
      {
        name: "Bosch",
        href: "/brand/bosch",
        sublabel: "Genuine Drills & Rotary Hammers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/1775065020988-bosch.png",
        type: "brand",
      },
      {
        name: "Polymak",
        href: "/brand/polymak",
        sublabel: "See Polymak Drill Machine Prices",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/f57be5f3-c823-4fa2-a051-b6c69abe0c4b.webp",
        type: "brand",
      },
    ],
  },

  // 12. Air Blower → Power Tools, Drill Machines, Bosch Spare Parts, Bosch
  "air-blower": {
    title: "Related Power Tools & Workshop Equipment",
    links: [
      {
        name: "Power Tools",
        href: "/category/power-tools",
        sublabel: "Industrial Power Equipment",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/bc36f3f6-5fd3-4b86-b08a-ac1752c373f8.webp",
        type: "category",
      },
      {
        name: "Drill Machines",
        href: "/category/drill-machines",
        sublabel: "Impact & Rotary Drills",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/b330ebef-144e-42b1-b45d-85df5bb9d7ae.webp",
        type: "category",
      },
      {
        name: "Bosch Spare Parts",
        href: "/category/bosch-spare-parts",
        sublabel: "Motor Parts & Brushes",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/7e202e64-cab7-4f4f-bb6c-bc8c90327419.webp",
        type: "category",
      },
      {
        name: "Bosch",
        href: "/brand/bosch",
        sublabel: "Genuine Power Tools",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/1775065020988-bosch.png",
        type: "brand",
      },
    ],
  },
};

/**
 * Smart topical fallbacks for any other category or brand page,
 * ensuring 4-6 highly relevant links from the same topic and
 * zero irrelevant cross-links.
 */
export function getRelatedLinks(slug: string, type: "category" | "brand"): RelatedLinksConfig {
  const normalizedSlug = slug.toLowerCase().trim();

  // 1. Direct match in configuration
  if (PER_PAGE_RELATED_LINKS[normalizedSlug]) {
    return PER_PAGE_RELATED_LINKS[normalizedSlug];
  }

  // 2. Topical fallback clusters:
  // Soldering & ESD Rework Cluster
  const solderingSlugs = [
    "soldering-iron",
    "soldering-station",
    "esd-supplies",
    "bakon",
    "yihua",
  ];
  if (solderingSlugs.includes(normalizedSlug)) {
    const solderingLinks: RelatedLinkItem[] = [
      {
        name: "Soldering Station",
        href: "/category/soldering-station",
        sublabel: "Lead-Free & Digital Rework",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/a3734a3c-26f6-467a-9f5d-a1e20cd09735.webp",
        type: "category",
      },
      {
        name: "Soldering Iron & Rod",
        href: "/category/soldering-iron",
        sublabel: "25W to 500W Copper Irons",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/a3734a3c-26f6-467a-9f5d-a1e20cd09735.webp",
        type: "category",
      },
      {
        name: "ESD Supplies",
        href: "/category/esd-supplies",
        sublabel: "Anti-Static Mats & Wrist Straps",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/a3734a3c-26f6-467a-9f5d-a1e20cd09735.webp",
        type: "category",
      },
      {
        name: "Bakon",
        href: "/brand/bakon",
        sublabel: "Soldering Stations & BK999",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/1775065015248-bakon.jpg",
        type: "brand",
      },
      {
        name: "Yihua",
        href: "/brand/yihua",
        sublabel: "Hot Air Rework Stations",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/brands/1775065097988-yihua.png",
        type: "brand",
      },
    ];
    return {
      title: "Related Soldering & ESD Equipment",
      links: solderingLinks.filter((item) => !item.href.endsWith(`/${normalizedSlug}`)),
    };
  }

  // Testing & Measurement Cluster
  const testingSlugs = [
    "insulation-tester",
    "oscilloscope",
    "borescope",
    "temperature-meter",
    "test-probes-leads",
    "vernier-caliper",
    "precision-micrometer",
    "tachometer",
    "fluke",
    "megger",
    "uni-t",
    "flir",
  ];
  if (testingSlugs.includes(normalizedSlug)) {
    const testingLinks: RelatedLinkItem[] = [
      {
        name: "Digital Multimeter",
        href: "/category/multimeter",
        sublabel: "True RMS & Benchtop",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/ee4cf1c8-90c8-4d64-8584-0eddb3fdfae0.webp",
        type: "category",
      },
      {
        name: "Clamp Meter",
        href: "/category/clamp-meter",
        sublabel: "Current & Voltage Testers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/5efc78c5-e35b-4400-a035-80822bae5735.webp",
        type: "category",
      },
      {
        name: "Electrical Tester",
        href: "/category/electrical-tester",
        sublabel: "Voltage & Continuity",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064921356-electrical-tester.png",
        type: "category",
      },
      {
        name: "Thermal Imager",
        href: "/category/thermal-imager",
        sublabel: "Infrared Cameras",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1d974173-b466-4fcd-8f01-a22c2497727e.webp",
        type: "category",
      },
    ];
    return {
      title: "Related Test & Measurement Equipment",
      links: testingLinks.filter((item) => !item.href.endsWith(`/${normalizedSlug}`)),
    };
  }

  // Dedicated Connectors & Terminal Cluster
  const connectorSlugs = [
    "connectors",
    "wire-connectors",
    "heavy-duty-multi-pin-connectors",
    "terminals",
  ];
  if (connectorSlugs.includes(normalizedSlug)) {
    const connectorLinks: RelatedLinkItem[] = [
      {
        name: "Connectors",
        href: "/category/connectors",
        sublabel: "Industrial Electrical Connectors",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1767286669330-eervh6dc5uf.png",
        type: "category",
      },
      {
        name: "Wire Joint Connectors",
        href: "/category/wire-connectors",
        sublabel: "Push-In & Quick Splice",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1767286669330-eervh6dc5uf.png",
        type: "category",
      },
      {
        name: "Heavy Duty Multi-Pin Connectors",
        href: "/category/heavy-duty-multi-pin-connectors",
        sublabel: "6, 16, 24, 32 Pin Rectangular",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1767286669330-eervh6dc5uf.png",
        type: "category",
      },
      {
        name: "Terminals",
        href: "/category/terminals",
        sublabel: "Lugs, Ring & Fork Terminals",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1767286669330-eervh6dc5uf.png",
        type: "category",
      },
      {
        name: "Crimping Tools",
        href: "/category/crimping-tools",
        sublabel: "Cable Lug & Terminal Crimpers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1767286669330-eervh6dc5uf.png",
        type: "category",
      },
    ];
    return {
      title: "Explore Connector Types & Wiring Terminals",
      links: connectorLinks.filter((item) => !item.href.endsWith(`/${normalizedSlug}`)),
    };
  }

  // Electrical Wiring & Hardware Cluster
  const wiringSlugs = [
    "cable-ties",
    "cable-glands",
    "jainson",
    "ke",
  ];
  if (wiringSlugs.includes(normalizedSlug)) {
    const wiringLinks: RelatedLinkItem[] = [
      {
        name: "Crimping Tools",
        href: "/category/crimping-tools",
        sublabel: "Hydraulic & Cable Crimpers",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1767286669330-eervh6dc5uf.png",
        type: "category",
      },
      {
        name: "Cable Ties",
        href: "/category/cable-ties",
        sublabel: "Nylon & Stainless Steel",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/a33584ba-476d-40ff-a0bc-918b8df36810.webp",
        type: "category",
      },
      {
        name: "Electrical Tester",
        href: "/category/electrical-tester",
        sublabel: "Voltage & Phase Sequence",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064921356-electrical-tester.png",
        type: "category",
      },
      {
        name: "Digital Multimeter",
        href: "/category/multimeter",
        sublabel: "Panel & Circuit Testing",
        image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/ee4cf1c8-90c8-4d64-8584-0eddb3fdfae0.webp",
        type: "category",
      },
    ];
    return {
      title: "Related Wiring & Electrical Hardware",
      links: wiringLinks.filter((item) => !item.href.endsWith(`/${normalizedSlug}`)),
    };
  }

  // Mechanical / Power Tools / Cutting Cluster
  const mechanicalLinks: RelatedLinkItem[] = [
    {
      name: "Power Tools",
      href: "/category/power-tools",
      sublabel: "Grinders, Cutters & Drills",
      image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/bc36f3f6-5fd3-4b86-b08a-ac1752c373f8.webp",
      type: "category",
    },
    {
      name: "Industrial Abrasives",
      href: "/category/abrasives",
      sublabel: "Grinding & Sanding",
      image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/2939e3fd-ee19-4b96-af08-38dc56c69d85.webp",
      type: "category",
    },
    {
      name: "Drill Machines",
      href: "/category/drill-machines",
      sublabel: "Rotary & Impact Drills",
      image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/b330ebef-144e-42b1-b45d-85df5bb9d7ae.webp",
      type: "category",
    },
    {
      name: "Cutting Blades & Accessories",
      href: "/category/cutting-blades-accessories",
      sublabel: "Diamond & Flap Wheels",
      image: "https://industryguru.s3.ap-southeast-2.amazonaws.com/categories/1775064904324-cutting-blades-accessories.jpg",
      type: "category",
    },
  ];
  return {
    title: "Related Industrial Tools & Equipment",
    links: mechanicalLinks.filter((item) => !item.href.endsWith(`/${normalizedSlug}`)),
  };
}
