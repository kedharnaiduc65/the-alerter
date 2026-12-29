import { OfflineEmergencyGuide } from '../types/disaster';

export const OFFLINE_EMERGENCY_GUIDES: OfflineEmergencyGuide[] = [
  {
    id: 'guide-flood',
    hazard: 'flood',
    title: 'Floods & Urban Waterlogging',
    subtitle: 'Riverine overflow, monsoon flash inundation & embankment breaches',
    severityProfile: 'Rapid-onset or prolonged stagnant water hazard with contaminated runoff and electrocution risks.',
    ndmaGuidelinesRef: 'NDMA Standard Operating Procedure for Flood Incident Command (SOP-FL-02)',
    before: [
      'Know the flood-risk elevation of your area and identify nearest elevated relief centers.',
      'Keep your 72-hour bug-out backpack readily accessible with sealed drinking water, halogen purification tablets, and copies of identity documents.',
      'Clear perimeter storm drains and install one-way check valves on house plumbing to prevent sewage backflow.',
      'Elevate heavy household electrical appliances and furniture onto higher masonry plinths or upper floors.',
      'Store sufficient dry rations (chana, roasted nuts, sattu, biscuits) and essential prescription medicines for at least 7 days.'
    ],
    during: [
      'Turn off the domestic electrical main circuit breaker and shut LPG gas cylinder valves before evacuating.',
      'NEVER attempt to walk or wade through rapidly flowing water. 15 cm (6 inches) of fast-moving current can sweep an adult off their feet.',
      'NEVER drive two-wheelers, cars, or autos through flooded streets. 60 cm (2 feet) of moving water will float most passenger vehicles.',
      'Use a sturdy bamboo stick to test ground firmness and uncover missing drainage manhole covers before taking steps.',
      'Stay completely away from submerged transformers, downed utility wires, and sagging overhead cables to avoid electrocution.'
    ],
    after: [
      'Do not consume borewell, tap, or open tank water until certified potable. Boil all drinking water vigorously for at least 3 minutes.',
      'Inspect exterior walls, foundations, and ceilings for structural cracks or subsidence before re-entering dwellings.',
      'Wear sturdy rubber-soled boots and heavy gloves while clearing flood debris to protect against broken glass, nails, and hidden venomous snakes.',
      'Discard all food supplies, raw vegetables, and packaged goods that came into direct contact with stagnant floodwaters.',
      'Report broken electric lines, collapsed bridges, or contaminated water mains to the District Emergency Operations Center (1077).'
    ],
    essentialKitTips: [
      'Chlorine / Halogen water purification tablets (minimum 50 tablets).',
      'High-decibel rescue whistle to signal NDRF/SDRF boat patrols.',
      'Waterproof sealed pouch containing Aadhaar cards, property deeds, and emergency currency.'
    ]
  },
  {
    id: 'guide-cyclone',
    hazard: 'cyclone',
    title: 'Cyclones & Coastal Storm Surges',
    subtitle: 'Severe cyclonic storms, gale-force winds & astronomical tidal surges',
    severityProfile: 'Violent winds (90-220+ kmph), torrential rainfall, structural wind damage and catastrophic sea surge.',
    ndmaGuidelinesRef: 'NDMA National Guidelines on Management of Cyclones (ISBN 978-81-906483-3-2)',
    before: [
      'Trim dead or overhanging tree branches near rooftops, electrical service lines, and compound walls.',
      'Board up or secure glass window panels. Criss-cross tape window glass to prevent flying shards if breached.',
      'Anchor loose tin sheets, asbestos roofs, water tanks, solar panels, and outdoor signs securely.',
      'Keep mobile phones, emergency LED lamps, and 20,000mAh power banks 100% charged before landfall.',
      'Heed official IMD Red/Orange warnings and evacuate immediately when instructed by District Disaster Wardens.'
    ],
    during: [
      'Remain strictly indoors inside the strongest, windowless central room or pucca corridor of the building.',
      'Disconnect power from electrical mains. Turn off gas regulator knobs tightly.',
      'DO NOT venture outside when winds abruptly drop to calm. This is the "eye of the storm"; gale winds will resume violently from the opposite direction within minutes.',
      'Keep listening to official battery-powered FM radio broadcasts (AIR / All India Radio) for authentic meteorological updates.',
      'If trapped near the coast during storm surge, move immediately to the highest concrete structure or inland designated cyclone shelter.'
    ],
    after: [
      'Wait for the official "All Clear" advisory from the District Disaster Management Authority before venturing outdoors.',
      'Watch out for fallen live electric cables; assume every downed wire is energized until certified by the electricity board.',
      'Do not consume loose water from open wells or reservoirs due to sea-water salinity and pathogen infiltration.',
      'Clear your compound of stagnant pools within 24 hours to prevent post-cyclone mosquito-borne disease outbreaks (dengue, malaria).',
      'Cooperate with local NDRF/SDRF rescue teams and volunteer distribution desks for safe rehabilitation.'
    ],
    essentialKitTips: [
      'Battery-operated or hand-crank portable AM/FM radio receiver.',
      'Emergency torch with spare alkaline batteries and weatherproof LED headlamp.',
      'Tarpaulin sheets (minimum 12x15 ft) for emergency shelter and roof protection.'
    ]
  },
  {
    id: 'guide-earthquake',
    hazard: 'earthquake',
    title: 'Earthquakes & Seismic Tremors',
    subtitle: 'Sudden ground displacement, fault rupture & structural collapse',
    severityProfile: 'Zero warning time; high risk of masonry failure, falling plaster, broken glass and subsequent aftershocks.',
    ndmaGuidelinesRef: 'NDMA National Guidelines on Management of Earthquakes (SOP-EQ-01)',
    before: [
      'Fasten heavy furniture, cupboards, water heaters, and bookshelves securely to masonry wall studs with L-brackets.',
      'Do not place heavy mirrors, photo frames, or sharp hanging fixtures directly over beds or seating areas.',
      'Identify safe interior spots in every room: under sturdy wooden desks, heavy dining tables, or against interior load-bearing walls.',
      'Locate main shut-off valves for domestic gas and main electrical circuit breakers; ensure all adult family members know how to operate them.',
      'Practice regular "Drop, Cover, and Hold On" family earthquake drills twice a year.'
    ],
    during: [
      'DROP to your hands and knees immediately to prevent being knocked over by ground shockwaves.',
      'COVER your head and neck under a sturdy table or desk. If no cover is available, crawl against an interior wall away from glass windows.',
      'HOLD ON to your shelter until shaking stops. Protect your eyes by pressing your face into your arms.',
      'If in bed, stay in bed; curl face down and cover your head and neck with thick pillows.',
      'DO NOT run outside during active shaking. Falling bricks, parapets, glass panes, and decorative cornices kill more people than full collapses.',
      'NEVER use elevators or lifts. If outdoors, move to open grounds away from high-rises, flyovers, and high-tension transmission towers.'
    ],
    after: [
      'Check yourself and family members for lacerations and fractures before moving. Administer immediate sterile first-aid.',
      'Expect aftershocks. Each aftershock can bring down already weakened structures; evacuate damaged masonry buildings cautiously.',
      'Inspect for domestic gas leaks by smell only. DO NOT ignite matchsticks, lighters, candles, or turn on electric light switches.',
      'Wear sturdy shoes and thick denim trousers to protect against thousands of broken glass pieces and sharp debris.',
      'Keep telephone lines clear for emergency life-and-death reports; send brief SMS or use offline mesh broadcasts to notify relatives of safety.'
    ],
    essentialKitTips: [
      'Heavy-duty leather work gloves and steel-toe/thick rubber-soled boots.',
      'Comprehensive trauma first-aid kit (burn dressings, sterile compression bandages, tourniquets, antiseptic).',
      'Loud emergency survival whistle (to alert NDRF canine search teams if trapped in rubble).'
    ]
  },
  {
    id: 'guide-heavy-rain',
    hazard: 'heavy_rainfall',
    title: 'Heavy Rainfall & Cloudbursts',
    subtitle: 'Extreme downpours, localized flash torrents & mountain cloudbursts',
    severityProfile: 'Rainfall exceeding 100-200 mm in a few hours leading to rapid hill torrents, sewer overload, and submerged roads.',
    ndmaGuidelinesRef: 'IMD Extreme Precipitation Operational Warning Protocol & CWC Flash Flood Guidance',
    before: [
      'Monitor IMD Doppler Weather Radar alerts for localized convective cloud systems and intense rain bands.',
      'Inspect home drainage downspouts and ensure roof gutters are free of dry leaves and silt.',
      'Relocate vehicles parked in underground basement parking lots or low-lying road depressions to higher ground.',
      'Store 3 days of clean drinking water in sealed containers in case municipal water treatment plants are flooded.',
      'Keep emergency phone numbers (112, 1077) saved in mobile contacts and written in your physical notebook.'
    ],
    during: [
      'Avoid sheltering under isolated roadside trees, bus stops with metal roofs, or temporary tin canopies.',
      'Stay off rural river causeways, low submersible bridges (chappars), and nullah banks; water levels can surge in seconds.',
      'Do not touch damp walls, electric pole guy wires, or outdoor advertisement signboards in waterlogged streets.',
      'If basement or ground floor begins flooding rapidly, move immediately to upper floors taking critical medicines and phone.',
      'If driving and vehicle stalls in rising water, abandon the vehicle immediately and seek higher ground on foot.'
    ],
    after: [
      'Watch out for localized culvert collapses and road undercutting before resuming travel.',
      'Disinfect all kitchen surfaces and utensils that were exposed to sewer overflow with bleach solution.',
      'Check drinking water supplies for turbidity or foul odor; boil or treat with sodium hypochlorite drops.',
      'Photograph property damage for insurance and government disaster compensation claims before cleanup.'
    ],
    essentialKitTips: [
      'Compact waterproof LED headlamp with spare batteries.',
      'Emergency survival poncho / heavy-duty rain suit.',
      'Sealed waterproof container for prescription medicines and baby food.'
    ]
  },
  {
    id: 'guide-landslide',
    hazard: 'landslide',
    title: 'Landslides & Hillside Slips',
    subtitle: 'Debris flows, slope failure, rockfalls & mudslides in hilly terrain',
    severityProfile: 'Triggered by prolonged rainfall or tremors; moves at destructive speeds carrying boulders and trees.',
    ndmaGuidelinesRef: 'NDMA National Guidelines on Management of Landslides and Snow Avalanches',
    before: [
      'Identify historical landslide zones, vulnerable scarp slopes, and drainage channels along hill roads.',
      'Observe slope warning signs: tilting trees, leaning telephone poles, sticking doors/windows, and new cracks in ground or masonry.',
      'Plant deep-rooting native vegetation (vetiver, bamboo) on exposed slope cuts to retard surface soil erosion.',
      'Never construct houses near the base or steep crest of unstable slopes or along natural mountain stream ravines.',
      'Plan at least two evacuation routes away from direct slope fall paths.'
    ],
    during: [
      'Listen for unusual sounds such as snapping trees, rumbling boulders, or sudden surges in muddy stream discharge.',
      'If indoors and evacuation is impossible, curl into a tight protective ball and protect your head under sturdy furniture.',
      'If caught outside in a sudden mudflow path, run quickly to the nearest stable high ground away from the slope path.',
      'Do not cross roads blocked by recent rockfall; secondary slides frequently follow within minutes.',
      'Stay alert when driving mountain highways (e.g. NH-58, NH-109, Western Ghats ghat roads); watch for falling rocks.'
    ],
    after: [
      'Stay away from slide areas. There is always danger of secondary slips, especially during continuous rainfall.',
      'Check for injured or trapped persons around the perimeter without entering the active slide zone.',
      'Direct search and rescue personnel (NDRF, ITBP, SDRF) to known locations of trapped dwellings.',
      'Check for ruptured water pipes, broken sewer lines, and broken gas lines; notify district public works authorities.'
    ],
    essentialKitTips: [
      'Bright signal cloth or emergency high-visibility rescue vest.',
      'Sturdy mountaineering or walking stick.',
      'Loud whistle and compact battery-operated siren.'
    ]
  },
  {
    id: 'guide-heatwave',
    hazard: 'heatwave',
    title: 'Heatwaves & Extreme Thermal Stress',
    subtitle: 'High wet-bulb temperatures, direct thermal radiation & heat stroke risks',
    severityProfile: 'Dangerous exertional heat stress, hyperthermia (>40°C core temp), dehydration and vital organ failure.',
    ndmaGuidelinesRef: 'NDMA National Guidelines on Preparation of Action Plan - Prevention and Management of Heatwave',
    before: [
      'Paint roofs with reflective white lime/cool-roof coatings to reduce indoor radiative heat absorption by up to 5°C.',
      'Keep curtains, blinds, and window shades drawn during peak sunlight hours (10:00 AM to 5:00 PM).',
      'Stock ORS (Oral Rehydration Solution) sachets, glucose powder, lemons, and rock salt at home and workplaces.',
      'Ensure family members vulnerable to heat (infants, pregnant women, elders >65 years) have shaded, well-ventilated rooms.',
      'Arrange shaded water troughs and feeding bowls for street dogs, birds, and livestock.'
    ],
    during: [
      'Drink water frequently throughout the day—at least 3 to 4 liters—even if not feeling thirsty.',
      'Consume traditional cooling liquids: ORS, tender coconut water, buttermilk (chaas), lemon water, and aam panna.',
      'Avoid stepping out under direct sun between 12:00 Noon and 3:30 PM unless an absolute life emergency.',
      'Wear loose, lightweight, light-colored cotton garments. Cover your head, neck, and ears with a damp towel, gamchha, or wide-brim hat.',
      'NEVER leave children or domestic pets inside parked cars, even with windows cracked; interior vehicle temperatures reach 60°C within 15 minutes.',
      'If someone exhibits dry hot skin, confusion, staggering, or loss of consciousness: Move them to cool shade immediately, douse their body with cold water, apply ice packs to armpits and groin, and call 108 / 112 immediately for emergency heat stroke transport.'
    ],
    after: [
      'Continue drinking electrolytes and rest in cool, cross-ventilated rooms to replenish lost bodily salts.',
      'Avoid heavy, protein-rich, oily, or stale spicy foods that increase internal metabolic heat production.',
      'Monitor urine color: dark yellow or amber indicates urgent dehydration requiring immediate fluid replacement.'
    ],
    essentialKitTips: [
      'Minimum 10 sachets of WHO-formulated ORS (Oral Rehydration Salts).',
      'Light-colored cotton gamchha / umbrella with UV-reflective underside.',
      'Digital oral thermometer to monitor body core temperatures.'
    ]
  },
  {
    id: 'guide-wildfire',
    hazard: 'wildfire',
    title: 'Wildfires & Forest Perimeter Fires',
    subtitle: 'Pine forest surface fires, dry grass fires & residential interface blazes',
    severityProfile: 'Rapid wind-driven fire spread, toxic smoke inhalation, flying embers and cut-off evacuation roads.',
    ndmaGuidelinesRef: 'Ministry of Environment, Forest and Climate Change & FSI Van Agni Safety Guidelines',
    before: [
      'Create a 10-meter "defensible space" clear of dry pine needles, dead brush, and fallen twigs around rural houses.',
      'Keep garden hoses, water storage tanks, and shovels readily available outside during dry pre-monsoon months.',
      'Clean dry leaves and pine needles from roof valleys, gutters, and porch awnings.',
      'Never dispose of lit cigarette butts, bidi ends, or burning charcoal anywhere near forest boundaries.',
      'Know at least two alternate road exits out of forested settlements toward wide municipal plains.'
    ],
    during: [
      'Call the Forest Fire Control Room (1926) or Emergency Services (112 / 101) immediately upon sighting columns of smoke.',
      'Shut all house windows, vents, and doors tightly to prevent flying embers from entering attic or living spaces.',
      'Soak cotton towels in water and wear them over nose and mouth to filter toxic particulate smoke (PM2.5).',
      'Wear 100% natural fiber clothing (cotton or wool); avoid synthetic, polyester, or nylon fabrics that melt upon radiant heat contact.',
      'Evacuate downhill toward plowed fields, concrete highways, or river beds. Never try to outrun a fire uphill; fires travel twice as fast upslope.'
    ],
    after: [
      'Do not enter burnt forest areas until authorized; smoldering root systems and underground fires can burn for days.',
      'Inspect roof perimeters, sheds, and eaves for lingering hot spots or hidden embers.',
      'Wear protective N95 masks while cleaning ash to prevent respiratory irritation.',
      'Report any re-igniting embers to local forest wardens and fire stations (101).'
    ],
    essentialKitTips: [
      'N95 particulate respirator masks (minimum 4 masks).',
      'Flame-resistant heavy cotton work gloves and protective eye goggles.',
      'Long-range LED torch to navigate dense smoke blankets.'
    ]
  }
];
