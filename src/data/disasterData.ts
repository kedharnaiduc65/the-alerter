import {
  DisasterAlert,
  EmergencyContact,
  ReliefCamp,
  SurvivalKitItem,
  PeerDevice,
  Conversation,
  PeerMessage,
  AppNotification,
} from '../types/disaster';

export interface DistrictPreset {
  id: string;
  name: string;
  state: string;
  coordinates: { latitude: number; longitude: number };
  vulnerabilityRating: 'High' | 'Moderate' | 'Low';
  zoneClassification: string;
  primaryRisk: string;
  weatherSummary: {
    temperatureC: number;
    condition: 'Sunny' | 'Partly Cloudy' | 'Rainy' | 'Thunderstorm' | 'Hot / Dry';
    rainfallMm: number;
    humidityPercent: number;
    windSpeedKmph: number;
  };
}

export const INDIAN_DISTRICTS: DistrictPreset[] = [
  {
    id: 'visakhapatnam',
    name: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    coordinates: { latitude: 17.6868, longitude: 83.2185 },
    vulnerabilityRating: 'High',
    zoneClassification: 'Bay of Bengal Cyclone Vulnerability Zone-I & Coastal Surge Area',
    primaryRisk: 'Cyclone & Coastal Inundation',
    weatherSummary: {
      temperatureC: 28,
      condition: 'Rainy',
      rainfallMm: 45,
      humidityPercent: 88,
      windSpeedKmph: 52,
    },
  },
  {
    id: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    coordinates: { latitude: 13.0827, longitude: 80.2707 },
    vulnerabilityRating: 'High',
    zoneClassification: 'Coromandel Coastal Flood & Tsunami Hazard Belt',
    primaryRisk: 'Heavy Rainfall & Urban Coastal Inundation',
    weatherSummary: {
      temperatureC: 31,
      condition: 'Thunderstorm',
      rainfallMm: 62,
      humidityPercent: 85,
      windSpeedKmph: 38,
    },
  },
  {
    id: 'kakinada',
    name: 'Kakinada',
    state: 'Andhra Pradesh',
    coordinates: { latitude: 16.9891, longitude: 82.2475 },
    vulnerabilityRating: 'High',
    zoneClassification: 'Godavari Estuary & Cyclone Landfall Belt',
    primaryRisk: 'Cyclone Landfall & Estuary Inundation',
    weatherSummary: {
      temperatureC: 29,
      condition: 'Rainy',
      rainfallMm: 35,
      humidityPercent: 86,
      windSpeedKmph: 44,
    },
  },
  {
    id: 'patna',
    name: 'Patna',
    state: 'Bihar',
    coordinates: { latitude: 25.5941, longitude: 85.1376 },
    vulnerabilityRating: 'High',
    zoneClassification: 'Ganges Riverine Flood Basin Zone-IV',
    primaryRisk: 'Monsoon River Inundation & Embankment Breach',
    weatherSummary: {
      temperatureC: 32,
      condition: 'Partly Cloudy',
      rainfallMm: 12,
      humidityPercent: 78,
      windSpeedKmph: 18,
    },
  },
  {
    id: 'mumbai',
    name: 'Mumbai Suburban',
    state: 'Maharashtra',
    coordinates: { latitude: 19.076, longitude: 72.8777 },
    vulnerabilityRating: 'Moderate',
    zoneClassification: 'Arabian Sea Coastal Surge & High Tide Zone',
    primaryRisk: 'Extreme Precipitation & High Tide Flood',
    weatherSummary: {
      temperatureC: 30,
      condition: 'Partly Cloudy',
      rainfallMm: 8,
      humidityPercent: 74,
      windSpeedKmph: 22,
    },
  },
  {
    id: 'dehradun',
    name: 'Dehradun',
    state: 'Uttarakhand',
    coordinates: { latitude: 30.3165, longitude: 78.0322 },
    vulnerabilityRating: 'High',
    zoneClassification: 'Himalayan Foothills Seismic Zone-IV & Landslide Belt',
    primaryRisk: 'Flash Flood, Cloudburst & Hillside Slips',
    weatherSummary: {
      temperatureC: 22,
      condition: 'Thunderstorm',
      rainfallMm: 78,
      humidityPercent: 92,
      windSpeedKmph: 28,
    },
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    coordinates: { latitude: 17.385, longitude: 78.4867 },
    vulnerabilityRating: 'Moderate',
    zoneClassification: 'Deccan Plateau - Heatwave & Urban Drainage Vulnerability',
    primaryRisk: 'Extreme Heatwave & Flash Urban Waterlogging',
    weatherSummary: {
      temperatureC: 41,
      condition: 'Hot / Dry',
      rainfallMm: 0,
      humidityPercent: 28,
      windSpeedKmph: 16,
    },
  },
  {
    id: 'shimla',
    name: 'Shimla',
    state: 'Himachal Pradesh',
    coordinates: { latitude: 31.1048, longitude: 77.1734 },
    vulnerabilityRating: 'High',
    zoneClassification: 'High-Altitude Himalayan Landslide & Wildfire Fringe',
    primaryRisk: 'Wildfire on Pine Slopes & Monsoon Slips',
    weatherSummary: {
      temperatureC: 24,
      condition: 'Partly Cloudy',
      rainfallMm: 5,
      humidityPercent: 45,
      windSpeedKmph: 20,
    },
  },
];

export const INITIAL_ALERTS: DisasterAlert[] = [
  // 1. Immediate Weather Warning - Cyclone (Critical)
  {
    id: 'alert-cyc-01',
    title: 'Severe Cyclonic Storm "Michaung" Approaching Coast',
    hazard: 'cyclone',
    severity: 'critical',
    climateCategory: 'immediate_weather',
    locationName: 'North Coastal Andhra & South Odisha Coast',
    district: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    timestamp: '2026-10-27T19:30:00Z',
    headline: 'Gale wind speed reaching 110-120 kmph gusting to 135 kmph expected over coastal sectors.',
    description:
      'The India Meteorological Department (IMD) has issued a RED WARNING for coastal districts. Landfall expected within 18 hours. Fishermen are strictly advised not to venture into deep sea. Coastal low-lying settlements are undergoing mandatory evacuation to designated storm shelters.',
    dos: [
      'Disconnect electrical mains and turn off domestic LPG valves immediately.',
      'Board up glass windows or tape them in an "X" pattern to resist shattering.',
      'Keep your 72-hour bug-out bag, emergency documents, and battery packs charged and within arm’s reach.',
      'Follow instructions from local police and NDRF battalions for timely evacuation.',
    ],
    donts: [
      'Do not venture outdoors under any circumstances, even during the "eye" of the cyclone when winds calm temporarily.',
      'Do not park vehicles under vulnerable trees, electric poles, or weak masonry sheds.',
      'Do not believe unverified social media rumours; rely solely on official SDMA/IMD broadcasts.',
    ],
    evacuationRoutes: 'Primary Route: NH-16 towards inland designated Cyclone Relief Centers (Govt Polytechnic & ZP High School shelters). Keep clear of coastal beach roads.',
    issuedBy: 'Cyclone Warning Division, India Meteorological Department (IMD) & APSDMA',
    affectedRadiusKm: 65,
    verificationStatus: 'official',
    isSaved: true,
    weatherMetrics: {
      temperatureC: 27,
      rainfallMm: 85,
      humidityPercent: 95,
      windSpeedKmph: 115,
    },
  },

  // 2. Immediate Weather Warning - Flash Flood / Heavy Rainfall (High)
  {
    id: 'alert-fld-02',
    title: 'Godavari River Flood Alert: Water Level Exceeding Second Warning Mark',
    hazard: 'flood',
    severity: 'high',
    climateCategory: 'immediate_weather',
    locationName: 'Godavari River Basin - Dowleswaram & Polavaram',
    district: 'Kakinada',
    state: 'Andhra Pradesh',
    timestamp: '2026-10-27T16:15:00Z',
    headline: 'Heavy inflows of 14.5 Lakh Cusecs from upper catchment. Low-lying island villages (Lanka villages) alerted.',
    description:
      'Central Water Commission (CWC) reports Godavari river flow rising sharply following incessant rains in catchment zones. Inundation anticipated across riparian settlements. SDRF motorboats dispatched for precautionary relocation of riverside livestock and elderly citizens.',
    dos: [
      'Move drinking water, dry rations, and livestock to higher ground immediately.',
      'Boil all water vigorously for 3 minutes or use halogen tablets before consumption.',
      'Keep bamboo sticks handy to gauge submerged water depths before walking.',
    ],
    donts: [
      'Do not attempt to drive two-wheelers or walk through moving floodwater higher than ankle depth (6 inches can knock down an adult).',
      'Do not touch submerged transformers or sagging power lines.',
      'Do not drink untreated borewell or tap water in flooded zones due to sewage backflow.',
    ],
    evacuationRoutes: 'Move towards elevated Flood Relief Camp at Municipal High Ground Center.',
    issuedBy: 'Central Water Commission (CWC) & State Disaster Management Authority',
    affectedRadiusKm: 42,
    verificationStatus: 'official',
    isSaved: false,
    weatherMetrics: {
      temperatureC: 28,
      rainfallMm: 64,
      humidityPercent: 88,
      windSpeedKmph: 35,
    },
  },

  // 3. Short-Term Severe Risk - Lightning & Thunderstorms (High)
  {
    id: 'alert-lt-03',
    title: 'Severe Lightning & Squall Alert for Coastal Coromandel Belt',
    hazard: 'lightning',
    severity: 'high',
    climateCategory: 'short_term_risk',
    locationName: 'North Coastal Tamil Nadu & South AP',
    district: 'Chennai',
    state: 'Tamil Nadu',
    timestamp: '2026-10-27T15:00:00Z',
    headline: 'Intense cloud-to-ground lightning strikes anticipated with localized wind squalls up to 60 kmph.',
    description:
      'Damini app radar tracking convective cloud cells over Chennai, Thiruvallur, and Kanchipuram. Severe cloud-to-ground electrostatic discharge threat over the next 4-6 hours.',
    dos: [
      'Seek shelter inside a fully enclosed concrete building or metal-topped hard vehicle.',
      'Unplug computers, TVs, and heavy electrical appliances.',
      'If caught in an open field, crouch down low into the "lightning ball" pose with feet together and hands on knees.',
    ],
    donts: [
      'Never take shelter under tall isolated trees or tin sheds in agricultural fields.',
      'Avoid plumbing fixtures, metal railings, and corded phones during active lightning.',
      'Do not swim, boat, or fish in open water bodies.',
    ],
    evacuationRoutes: 'Remain indoors inside permanent pucca buildings.',
    issuedBy: 'Indian Institute of Tropical Meteorology (IITM) & Tamil Nadu SDMA',
    affectedRadiusKm: 35,
    verificationStatus: 'official',
    isSaved: false,
    weatherMetrics: {
      temperatureC: 30,
      rainfallMm: 42,
      humidityPercent: 90,
      windSpeedKmph: 58,
    },
  },

  // 4. Short-Term Severe Risk - Extreme Heatwave (Moderate to High)
  {
    id: 'alert-ht-04',
    title: 'Severe Heatwave Warning: Peak Afternoon Temperatures 44°C - 46°C',
    hazard: 'heatwave',
    severity: 'high',
    climateCategory: 'short_term_risk',
    locationName: 'Central Deccan Plateau & Interior Coastal Belt',
    district: 'Hyderabad',
    state: 'Telangana',
    timestamp: '2026-10-27T11:00:00Z',
    headline: 'High wet-bulb heat stress. Severe risk for outdoor laborers, elderly, and infants.',
    description:
      'IMD issues Orange heatwave alert across Telangana and coastal interior plains. Extreme dry thermal radiation from 11:30 AM to 4:00 PM. High risk of exertional heat cramps, dehydration, and sunstroke.',
    dos: [
      'Consume ORS, buttermilk, coconut water, or salted lemon water frequently even if not feeling thirsty.',
      'Wear loose, light-colored cotton clothing and cover head with a wet towel or umbrella outdoors.',
      'Provide shaded resting enclosures and fresh water for domestic animals.',
    ],
    donts: [
      'Do not leave children or pets inside parked vehicles even with cracked windows.',
      'Avoid high-protein and stale spicy foods which increase metabolic heat production.',
      'Do not consume alcohol or excessively sugary aerated drinks that accelerate dehydration.',
    ],
    evacuationRoutes: 'Public Cool-Roof shelters and Community ORS distribution booths open at all primary health centers (PHCs).',
    issuedBy: 'National Disaster Management Authority (NDMA) & IMD',
    affectedRadiusKm: 120,
    verificationStatus: 'official',
    isSaved: false,
    weatherMetrics: {
      temperatureC: 45,
      rainfallMm: 0,
      humidityPercent: 22,
      windSpeedKmph: 14,
    },
  },

  // 5. Immediate Weather Warning - Landslide & Cloudburst Risk (Moderate)
  {
    id: 'alert-ls-05',
    title: 'High Precipitation & Landslide Caution on Hill Slopes',
    hazard: 'landslide',
    severity: 'moderate',
    climateCategory: 'immediate_weather',
    locationName: 'Hilly Ghat Passages & Valley Slopes',
    district: 'Dehradun',
    state: 'Uttarakhand',
    timestamp: '2026-10-27T08:20:00Z',
    headline: 'Soil saturation threshold crossed on steep road bends. Precautionary travel restrictions.',
    description:
      'Geological Survey of India (GSI) rainfall threshold early warning alert. Active debris chutes and mud slips detected on bypass roads. Heavy vehicular movement restricted until slope stabilization checks conclude.',
    dos: [
      'Listen for unusual sounds like trees cracking or boulders knocking together on slopes.',
      'Evacuate immediately if river water in mountain streams turns suddenly muddy or volume drops abruptly.',
      'Stay tuned to hill highway traffic police radio bulletins.',
    ],
    donts: [
      'Do not halt or picnic near steep excavated hillsides or under overhanging rocks.',
      'Do not cross bridges when river torrents carry visible timber and boulders.',
    ],
    evacuationRoutes: 'Valley Highway Exit 4 toward District Community Hall.',
    issuedBy: 'Geological Survey of India (GSI) & Highway Emergency Patrol',
    affectedRadiusKm: 25,
    verificationStatus: 'official',
    isSaved: false,
    weatherMetrics: {
      temperatureC: 21,
      rainfallMm: 68,
      humidityPercent: 94,
      windSpeedKmph: 22,
    },
  },

  // 6. Long-Term Climate Risk - Drought & Groundwater Stress (Moderate)
  {
    id: 'alert-dr-06',
    title: 'Seasonal Agricultural Drought & Soil Moisture Deficit',
    hazard: 'drought',
    severity: 'moderate',
    climateCategory: 'long_term_climate',
    locationName: 'Marathwada & Rayalaseema Rain-Shadow Belt',
    district: 'Hyderabad',
    state: 'Telangana',
    timestamp: '2026-10-26T10:00:00Z',
    headline: 'Root-zone soil moisture 38% below historical normal for October post-monsoon period.',
    description:
      'Central Ground Water Board (CGWB) & Mahalanobis National Crop Forecast Centre assessment indicates semi-critical reservoir storage levels. Farmers advised on micro-irrigation scheduling and fodder banking.',
    dos: [
      'Adopt drip and sprinkler irrigation during early mornings to minimize evaporative loss.',
      'Implement mulching around standing horticultural crops to preserve soil moisture.',
      'Harvest household greywater for kitchen gardens and livestock cooling.',
    ],
    donts: [
      'Avoid flood irrigation methods for water-intensive cash crops.',
      'Do not leave open farm ponds unshaded or uncovered.',
    ],
    evacuationRoutes: 'Not applicable; advisory for water budgeting and community tank conservation.',
    issuedBy: 'Ministry of Agriculture & Mahalanobis National Crop Forecast Centre',
    affectedRadiusKm: 200,
    verificationStatus: 'official',
    isSaved: false,
  },

  // 7. Immediate Weather Warning - Wildfire / Forest Fire (Moderate)
  {
    id: 'alert-wf-07',
    title: 'Dry Pine Needle Fire Vulnerability on Ridge Slopes',
    hazard: 'wildfire',
    severity: 'moderate',
    climateCategory: 'immediate_weather',
    locationName: 'Lower Western Himalayan Ridge Forest',
    district: 'Shimla',
    state: 'Himachal Pradesh',
    timestamp: '2026-10-27T07:15:00Z',
    headline: 'High flammability index detected due to dry pine needles and low relative humidity.',
    description:
      'Forest Survey of India (FSI) SNPP-VIIRS satellite thermal anomaly tracking shows active surface fires in reserved forest compartments. Forest department fire-watchers deployed with leaf blowers.',
    dos: [
      'Clear a 10-meter defensible space of dry brush and fallen pine needles around rural dwellings.',
      'Report any column of white/grey smoke immediately to Forest Control Room: 1926.',
    ],
    donts: [
      'Never discard lit cigarette butts or leave unextinguished campfires near forest fringes.',
      'Do not burn crop stubble or agricultural waste near forested boundaries.',
    ],
    evacuationRoutes: 'Paved district road toward valley municipal ground.',
    issuedBy: 'Forest Survey of India (FSI) Van Agni Portal',
    affectedRadiusKm: 18,
    verificationStatus: 'official',
    isSaved: false,
  },

  // 8. Immediate Warning - Earthquake Tremor (Low/Advisory)
  {
    id: 'alert-eq-08',
    title: 'Moderate Seismic Tremor M4.8 Detected in Himalayan Foothills',
    hazard: 'earthquake',
    severity: 'low',
    climateCategory: 'immediate_weather',
    locationName: 'Garhwal Region Foothills',
    district: 'Dehradun',
    state: 'Uttarakhand',
    timestamp: '2026-10-27T14:45:00Z',
    headline: 'Epicenter depth 12 km. Minor tremors felt across valley. Aftershock monitoring active.',
    description:
      'National Center for Seismology (NCS) recorded magnitude 4.8 tremor. No catastrophic structural damage reported, but vulnerable old masonry buildings are advised to inspect for hairline cracks.',
    dos: [
      'Remember DROP, COVER, and HOLD ON under sturdy furniture away from glass windows.',
      'If outdoors, move immediately to open spaces away from tall buildings, power lines, and flyovers.',
      'Keep shoes on at all times to prevent lacerations from fallen glass and broken plaster.',
    ],
    donts: [
      'Do not use elevators; use stairwells cautiously after ground shaking has halted.',
      'Do not ignite matches, lighters, or light switches until gas lines are verified leak-free.',
    ],
    evacuationRoutes: 'Assemble at designated Open Ground Stadium and Cantonment Parade grounds.',
    issuedBy: 'National Center for Seismology (NCS) & Uttarakhand SDMA',
    affectedRadiusKm: 30,
    verificationStatus: 'official',
    isSaved: false,
  },

  // 9. Long-Term Climate Information - Coastal Sea Level & Storm Surge Trends
  {
    id: 'alert-clim-09',
    title: 'Decadal Bay of Bengal Sea Surface Temperature & Cyclone Frequency Analysis',
    hazard: 'climate_risk',
    severity: 'low',
    climateCategory: 'long_term_climate',
    locationName: 'East Coast Continental Shelf Basin',
    district: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    timestamp: '2026-10-25T12:00:00Z',
    headline: 'Post-monsoon cyclone rapid intensification rate up 28% over 30-year climate baseline.',
    description:
      'Indian National Centre for Ocean Information Services (INCOIS) climate brief highlights sustained 30°C sea surface temperatures accelerating tropical cyclogenesis in the Bay of Bengal.',
    dos: [
      'Participate in coastal mangrove bio-shield plantation initiatives.',
      'Construct rainwater harvesting recharging pits to prevent saline ingress into coastal aquifers.',
    ],
    donts: [
      'Do not undertake unauthorized construction within CRZ-I (Coastal Regulation Zone) intertidal boundaries.',
    ],
    issuedBy: 'Indian National Centre for Ocean Information Services (INCOIS)',
    affectedRadiusKm: 500,
    verificationStatus: 'official',
    isSaved: false,
    expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
  },

  // 10. Expired Alert for demonstration of expiry tracking
  {
    id: 'alert-past-exp-10',
    title: 'Coastal High Wind & Squall Advisory (Concluded)',
    hazard: 'cyclone',
    severity: 'moderate',
    climateCategory: 'immediate_weather',
    locationName: 'South Coromandel Coast',
    district: 'Chennai',
    state: 'Tamil Nadu',
    timestamp: new Date(Date.now() - 48 * 3600 * 1000).toISOString(), // 48h ago
    expiresAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(), // Expired 12h ago
    headline: 'Squally weather has weakened; sea conditions returning to moderate. Advisory has lapsed.',
    description:
      'IMD Regional Meteorological Centre reports deep depression has moved inland and dissipated into a low-pressure trough. Gale warnings are withdrawn.',
    dos: [
      'Normal coastal activities may resume with standard maritime safety precautions.',
      'Check local harbor master bulletin before venturing into deep sea.',
    ],
    donts: [
      'Do not heed outdated warning graphics circulating on social media.',
    ],
    issuedBy: 'IMD Regional Meteorological Centre Chennai',
    affectedRadiusKm: 40,
    verificationStatus: 'official',
    isSaved: false,
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'RED ALERT: Severe Cyclonic Storm "Michaung"',
    message: 'Gale wind warning 110-120 kmph issued by IMD for North Coastal Andhra & South Odisha.',
    timestamp: '15 mins ago',
    severity: 'critical',
    read: false,
    alertId: 'alert-cyc-01',
  },
  {
    id: 'notif-2',
    title: 'CWC Flood Warning: Godavari River Flow Rising',
    message: 'Water levels approaching 2nd warning mark at Dowleswaram barrage. Low-lying hamlets alerted.',
    timestamp: '2 hours ago',
    severity: 'high',
    read: false,
    alertId: 'alert-fld-02',
  },
  {
    id: 'notif-3',
    title: 'Lightning Safety Protocol Activated',
    message: 'IITM radar detects intense thunderstorm activity over Chennai-Thiruvallur belt.',
    timestamp: '4 hours ago',
    severity: 'high',
    read: true,
    alertId: 'alert-lt-03',
  },
  {
    id: 'notif-4',
    title: 'Daily Offline Safety Cache Synchronized',
    message: 'Emergency contacts, relief camp listings, and first-aid SOPs verified offline.',
    timestamp: 'Yesterday',
    severity: 'low',
    read: true,
  },
];

export const SURVIVAL_KIT_ITEMS: SurvivalKitItem[] = [
  { id: 'sk-1', category: 'water', item: 'Sealed Bottled Drinking Water', quantity: '4 Liters / Person / Day (3-Day Supply)', checked: true },
  { id: 'sk-2', category: 'water', item: 'Water Purification Tablets (Halogen/Chlorine)', quantity: '1 Strip (50 tabs)', checked: true },
  { id: 'sk-3', category: 'food', item: 'High-Calorie Non-Perishable Food (Chana, Dry Fruits, Biscuits)', quantity: '3-Day Ration / Person', checked: false },
  { id: 'sk-4', category: 'food', item: 'Electrolyte Packets (WHO-ORS)', quantity: '10 Sachets', checked: true },
  { id: 'sk-5', category: 'first-aid', item: 'First-Aid Kit (Sterile Gauze, Antiseptic, Bandages)', quantity: '1 Comprehensive Kit', checked: true },
  { id: 'sk-6', category: 'first-aid', item: 'Personal Prescription Medications', quantity: '7-Day Minimum Supply', checked: false },
  { id: 'sk-7', category: 'tools', item: 'LED Torch / Flashlight + Extra AA/AAA Batteries', quantity: '2 Units', checked: true },
  { id: 'sk-8', category: 'tools', item: 'Hand-Crank or Battery FM Radio', quantity: '1 Unit', checked: false },
  { id: 'sk-9', category: 'tools', item: 'Loud Emergency Whistle (For Search & Rescue Signal)', quantity: '1 Per Family Member', checked: true },
  { id: 'sk-10', category: 'tools', item: 'Power Bank (20,000 mAh fully charged)', quantity: '1 Unit + USB Cables', checked: true },
  { id: 'sk-11', category: 'tools', item: 'Multi-Tool Knife / Can Opener', quantity: '1 Heavy Duty Tool', checked: false },
  { id: 'sk-12', category: 'documents', item: 'Aadhaar / Voter ID / Ration Card Copies in Waterproof Bag', quantity: 'Originals/Photocopies', checked: true },
  { id: 'sk-13', category: 'documents', item: 'Emergency Cash in Small Denominations (₹500 / ₹100 / ₹50)', quantity: '₹3,000 - ₹5,000 Cash', checked: false },
];

export const EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'con-1',
    name: 'Unified National Emergency Hotline',
    organization: 'Ministry of Home Affairs, Govt of India',
    phone: '112',
    tollFree: true,
    service: 'All Emergency Responses (Police, Fire, Medical, Disaster)',
    description: 'Single unified 24x7 toll-free emergency number across all States & UTs in India. Accessible even without SIM or carrier signal.',
  },
  {
    id: 'con-2',
    name: 'National Disaster Response Force (NDRF) HQ',
    organization: 'NDRF Control Room New Delhi',
    phone: '1078',
    tollFree: true,
    service: 'Specialized Tactical Disaster Search & Rescue',
    description: 'Direct tactical operations command for cyclone landfall, deep flood rescues, and building collapse.',
  },
  {
    id: 'con-3',
    name: 'State Disaster Management Authority (SDMA)',
    organization: 'State Emergency Operations Center (SEOC)',
    phone: '1070',
    tollFree: true,
    service: 'State Relief & Emergency Coordination',
    description: 'Centralized state control room for evacuation logistical support and relief material dispatch.',
  },
  {
    id: 'con-4',
    name: 'District Disaster Management Cell (DDMA)',
    organization: 'District Collectorate Emergency Desk',
    phone: '1077',
    tollFree: true,
    service: 'Localized District Triage & Shelter Access',
    description: 'Local revenue and rescue officers coordinating cyclone shelters, food packets, and road clearance.',
  },
  {
    id: 'con-5',
    name: 'Police Emergency Response',
    organization: 'State Police Headquarters Control Room',
    phone: '100',
    tollFree: true,
    service: 'Law, Order, Evacuation Security & Perimeter Control',
    description: 'Immediate police intervention for law and order, community safeguarding, and route escorts.',
  },
  {
    id: 'con-6',
    name: 'Fire & Emergency Rescue Services',
    organization: 'State Fire Service Department',
    phone: '101',
    tollFree: true,
    service: 'Firefighting, Tree Cutting & Heavy Extraction',
    description: 'Heavy equipment rescue for cleared roadways, fallen live trees, and trapped citizens.',
  },
  {
    id: 'con-7',
    name: 'Emergency Medical Ambulance Service',
    organization: 'National Health Mission / GVK-EMRI',
    phone: '108',
    tollFree: true,
    service: 'Life Support Ambulance & Critical First-Aid Transport',
    description: 'Immediate paramedic response for trauma, burns, drowning, and serious medical emergencies.',
  },
  {
    id: 'con-8',
    name: 'Childline Emergency Helpline',
    organization: 'Ministry of Women and Child Development',
    phone: '1098',
    tollFree: true,
    service: 'Child Protection, Missing Children & Care in Disasters',
    description: '24-hour free emergency phone service for children separated or in need of care and protection.',
  },
  {
    id: 'con-9',
    name: 'Women Helpline Desk',
    organization: 'National Commission for Women / State Police',
    phone: '1091',
    tollFree: true,
    service: 'Women in Distress & Safe Shelter Evacuation',
    description: 'Dedicated round-the-clock emergency assistance and secure shelter referral for women.',
  },
  {
    id: 'con-10',
    name: 'Indian Coast Guard SAR',
    organization: 'Indian Coast Guard Maritime Rescue Hub',
    phone: '1554',
    tollFree: true,
    service: 'Maritime Search & Coastal Evacuation',
    description: 'Sea rescue for stranded fishing vessels and coastal hamlet evacuation along shores.',
  },
  {
    id: 'con-11',
    name: 'Indian Railway Emergency Assistance',
    organization: 'Ministry of Railways, Govt of India',
    phone: '139',
    tollFree: true,
    service: 'Train Accident Inquiries, Diversions & Relief Trains',
    description: 'Unified railway inquiry for emergency train diversions, stranded passenger relief, and special evacuation trains.',
  },
  {
    id: 'con-12',
    name: 'LPG Gas Leakage Emergency Helpline',
    organization: 'Ministry of Petroleum & Natural Gas (OMCs)',
    phone: '1906',
    tollFree: true,
    service: '24x7 Cooking Gas Leak & Cylinder Safety Response',
    description: 'All-India emergency helpline to report domestic LPG gas leaks, damaged regulators, or cylinder hazards during disasters.',
  },
  {
    id: 'con-13',
    name: 'Forest Fire & Wildlife Helpline',
    organization: 'State Forest Departments ("Hello Forest")',
    phone: '1926',
    tollFree: true,
    service: 'Forest Fire Reporting & Wildlife Distress Rescue',
    description: '24x7 helpline adopted by multiple Indian state forest departments to report wildfires, smoke plumes, and wildlife emergencies.',
  },
  {
    id: 'con-14',
    name: 'Health & Medical Advisory Helpline',
    organization: 'National Health Mission (NHM) / State Health Depts',
    phone: '104',
    tollFree: true,
    service: 'Medical Advice, Blood Availability & Health Counseling',
    description: 'Centralized non-emergency health guidance operated by state health departments. For life-threatening emergencies, always dial 108 or 112.',
  },
];

export const RELIEF_CAMPS: ReliefCamp[] = [
  {
    id: 'rc-1',
    name: 'Government Polytechnic Cyclone Relief Shelter',
    district: 'Visakhapatnam',
    distanceKm: 2.4,
    capacity: 1200,
    currentOccupancy: 480,
    facilities: ['Backup Solar Power', 'RO Purified Drinking Water', 'First-Aid Medical Desk', 'Dedicated Women & Child Section', 'Community Kitchen'],
    contactNumber: '+91 891 2568400',
    address: 'Near Old Post Office Junction, Beach Road Corridor, Visakhapatnam',
  },
  {
    id: 'rc-2',
    name: 'Zilla Parishad High Ground Flood Shelter',
    district: 'Kakinada',
    distanceKm: 4.8,
    capacity: 850,
    currentOccupancy: 310,
    facilities: ['Elevated Plinth (>4m)', 'Life Jackets & Rafts Staged', 'ORS & Antivenom Depot', 'Sanitation Blocks'],
    contactNumber: '+91 884 2379100',
    address: 'Main Canal High Bank, Sarpavaram, Kakinada',
  },
  {
    id: 'rc-3',
    name: 'Indoor Stadium Disaster Evacuation Camp',
    district: 'Chennai',
    distanceKm: 3.1,
    capacity: 2500,
    currentOccupancy: 1100,
    facilities: ['Heavy Diesel GenSets', 'Mobile Medical Team (Ambulance 108 Staged)', 'Drinking Water Tankers', 'Sanitary Kits'],
    contactNumber: '+91 44 25384500',
    address: 'Jawaharlal Nehru Indoor Complex, Periamet, Chennai',
  },
];

export const PEER_DEVICES_DEMO: PeerDevice[] = [
  {
    id: 'peer-1',
    name: 'Volunteer Ramesh (NDRF Trained)',
    role: 'Relief Volunteer',
    distanceMeters: 14,
    rssi: -58,
    lastSeen: '12s ago',
    status: 'active',
    batteryPercent: 88,
    isDirectHop: true,
  },
  {
    id: 'peer-2',
    name: 'Dr. Sunita - Community Medical Post',
    role: 'First Responder',
    distanceMeters: 45,
    rssi: -72,
    lastSeen: '35s ago',
    status: 'relaying',
    batteryPercent: 74,
    isDirectHop: true,
  },
  {
    id: 'peer-3',
    name: 'Relief Shelter Mesh Beacon #04',
    role: 'Community Relay Node',
    distanceMeters: 120,
    rssi: -84,
    lastSeen: '1m ago',
    status: 'relaying',
    batteryPercent: 95,
    isDirectHop: false,
  },
  {
    id: 'peer-4',
    name: 'Priya S. (Neighbor - Flat 302)',
    role: 'Resident',
    distanceMeters: 8,
    rssi: -48,
    lastSeen: 'Just now',
    status: 'active',
    batteryPercent: 62,
    isDirectHop: true,
  },
];

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-broadcast',
    title: 'Local Mesh SOS Broadcast Channel',
    type: 'emergency-broadcast',
    lastMessage: '[SOS ALERT] Family of 4 safe on 2nd floor, drinking water available.',
    lastTimestamp: '20:45',
    unreadCount: 2,
    isPeerConnected: false,
  },
  {
    id: 'conv-volunteer',
    title: 'Volunteer Ramesh (Relief Volunteer)',
    type: 'direct',
    lastMessage: 'All clear on Sector 4 road. NDRF boat arriving at ferry ghat in 15 mins.',
    lastTimestamp: '20:30',
    unreadCount: 0,
    isPeerConnected: false,
  },
  {
    id: 'conv-medical',
    title: 'Dr. Sunita - Medical Post',
    type: 'direct',
    lastMessage: 'First-aid supplies and ORS pouches restocked at shelter room 3.',
    lastTimestamp: '19:15',
    unreadCount: 0,
    isPeerConnected: false,
  },
];

export const SAMPLE_PEER_MESSAGES: Record<string, PeerMessage[]> = {
  'conv-broadcast': [
    {
      id: 'msg-1',
      conversationId: 'conv-broadcast',
      senderName: 'Mesh Control Beacon #04',
      text: 'Emergency mesh repeater operational. Broadcast range approx 150m. Share urgent assistance requests here.',
      timestamp: '20:10',
      isOutgoing: false,
      deliveryStatus: 'delivered',
      hopCount: 2,
    },
    {
      id: 'msg-2',
      conversationId: 'conv-broadcast',
      senderName: 'Priya S.',
      text: 'Our power cut off at 7 PM. Does anyone know if the drinking water tanker arrived at the community hall?',
      timestamp: '20:25',
      isOutgoing: false,
      deliveryStatus: 'delivered',
      hopCount: 1,
    },
    {
      id: 'msg-3',
      conversationId: 'conv-broadcast',
      senderName: 'Volunteer Ramesh',
      text: 'Yes! Municipal tanker parked next to Panchayat office. Bring clean closed buckets.',
      timestamp: '20:32',
      isOutgoing: false,
      deliveryStatus: 'delivered',
      hopCount: 1,
    },
    {
      id: 'msg-4',
      conversationId: 'conv-broadcast',
      senderName: 'You (Local Peer)',
      text: '[SOS STATUS] Family safe on 2nd floor, power backup remaining 4 hours.',
      timestamp: '20:45',
      isOutgoing: true,
      deliveryStatus: 'queued',
      hopCount: 1,
    },
  ],
  'conv-volunteer': [
    {
      id: 'msg-v1',
      conversationId: 'conv-volunteer',
      senderName: 'Volunteer Ramesh',
      text: 'Hello, are you located in the low-lying riverbank colony?',
      timestamp: '20:15',
      isOutgoing: false,
      deliveryStatus: 'delivered',
      hopCount: 1,
    },
    {
      id: 'msg-v2',
      conversationId: 'conv-volunteer',
      senderName: 'You',
      text: 'We are about 300 meters above the high water embankment, safe right now.',
      timestamp: '20:22',
      isOutgoing: true,
      deliveryStatus: 'queued',
      hopCount: 1,
    },
  ],
  'conv-medical': [
    {
      id: 'msg-m1',
      conversationId: 'conv-medical',
      senderName: 'Dr. Sunita',
      text: 'First-aid supplies and ORS pouches restocked at shelter room 3. Let me know if anyone has diabetic insulin cooling needs.',
      timestamp: '19:15',
      isOutgoing: false,
      deliveryStatus: 'delivered',
      hopCount: 2,
    },
  ],
};

export interface OfflineQAPair {
  keywords: string[];
  question: string;
  answer: string;
  category: 'cyclone' | 'flood' | 'earthquake' | 'heatwave' | 'first-aid' | 'water';
}

export const OFFLINE_KNOWLEDGE_BASE: OfflineQAPair[] = [
  {
    keywords: ['cyclone', 'storm', 'wind', 'landfall', 'gale', 'eye'],
    question: 'What immediate steps should I take during a severe cyclone landfall?',
    category: 'cyclone',
    answer:
      '1. Stay inside the strongest room of the house (central interior room with least windows).\n2. Turn off the main electric switch and domestic cooking gas (LPG) cylinder valve.\n3. Beware of the "Eye of the Cyclone": If winds suddenly drop dead calm, DO NOT GO OUTSIDE. The other half of the eyewall will hit in reverse direction with furious intensity within minutes.\n4. Keep your phone on extreme battery saver and use SMS or offline mesh messaging.\n5. If the building develops cracks, shelter beneath heavy furniture or mattresses.',
  },
  {
    keywords: ['flood', 'water', 'rising', 'inundation', 'drowning', 'current'],
    question: 'How do I survive rising floodwaters safely?',
    category: 'flood',
    answer:
      '1. Turn off all electrical breakers BEFORE water enters the premises. Never touch fuse boxes when standing in water.\n2. Move vertically to upper floors or rooftop. Take your survival kit, drinking water, and bright cloth/whistle for signaling rescue helicopters.\n3. NEVER walk or drive through flowing water. Just 15 cm (6 inches) of moving water can sweep an adult off balance; 30 cm can float a small car.\n4. Beware of snakes and reptiles seeking dry shelter on window grilles and door sills.\n5. Never consume floodwater; boil water vigorously or use purification tablets.',
  },
  {
    keywords: ['earthquake', 'quake', 'tremor', 'shaking', 'drop cover hold'],
    question: 'What is the correct protocol during an earthquake shaking?',
    category: 'earthquake',
    answer:
      '1. DROP down onto your hands and knees.\n2. COVER your head and neck under sturdy furniture (desk or heavy table). If no desk, crouch against an interior wall covering your head with arms.\n3. HOLD ON until shaking stops completely.\n4. DO NOT run outside during active shaking; falling glass and parapets are the #1 cause of fatal injuries.\n5. DO NOT use elevators. Check for gas leaks (smell of sulfur) before striking any flame.',
  },
  {
    keywords: ['snake', 'snakebite', 'venom', 'viper', 'cobra', 'krait'],
    question: 'What is the critical first-aid for a snakebite during floods?',
    category: 'first-aid',
    answer:
      '1. IMMOBILIZE the bitten limb immediately with a splint (keep it below heart level). Minimize movement.\n2. Calm the victim; keeping heart rate low delays venom spread.\n3. DO NOT cut the wound, DO NOT suck venom, and DO NOT apply a tight arterial tourniquet (this causes gangrene).\n4. Remove rings, bangles, and tight shoes before swelling sets in.\n5. Transport immediately to the nearest Primary Health Center (PHC) equipped with Polyvalent Anti-Snake Venom (ASV). Call 108.',
  },
  {
    keywords: ['cpr', 'cardiac', 'unresponsive', 'breathing', 'chest compression'],
    question: 'How to perform emergency bystander Hands-Only CPR?',
    category: 'first-aid',
    answer:
      '1. Check responsiveness and call 112 / 108 immediately.\n2. Place heel of one hand in the center of the victim’s chest, interlock the fingers of your second hand on top.\n3. Push HARD and FAST in the center of the chest at 100-120 beats per minute (to the tempo of the song "Stayin’ Alive").\n4. Compress at least 5 cm (2 inches) deep, allowing full chest recoil between compressions.\n5. Continue without stopping until paramedics arrive or victim shows obvious signs of breathing.',
  },
  {
    keywords: ['water', 'purify', 'boil', 'chlorine', 'drinking', 'contamination'],
    question: 'How to make contaminated flood water safe for drinking offline?',
    category: 'water',
    answer:
      '1. Coarse Strain: Pour dirty water through a clean cotton sari or clean folded cloth into a vessel to remove suspended silt.\n2. Rolling Boil: Heat water until it reaches a vigorous, rolling boil for at least 3 FULL MINUTES. Let cool naturally.\n3. Chemical Disinfection: If fuel is unavailable, add Halogen / Chlorine tablets (standard 0.5g tablet per 20 liters) or 2-3 drops of unscented 5% household bleach per liter. Wait 30 minutes before drinking.\n4. Store exclusively in covered, clean containers.',
  },
  {
    keywords: ['heatstroke', 'heat', 'sunstroke', 'hyperthermia', 'dehydration'],
    question: 'How do you treat acute heatstroke or severe heat exhaustion?',
    category: 'heatwave',
    answer:
      '1. Move victim immediately into shaded, ventilated shelter or air-cooled area.\n2. Loosen all tight clothing and elevate feet slightly.\n3. Active Cooling: Spray cool water over body and fan vigorously; apply ice packs or cold wet towels to armpits, groin, and neck.\n4. If conscious and able to swallow, give sips of chilled ORS or lightly salted water.\n5. If confused, vomiting, or unconscious, DO NOT force fluids; turn on side (recovery position) and call 108 urgently.',
  },
];
