import {
  NotificationItem,
  RecyclingRule,
  ScheduledPickup,
  SectorOption,
  WasteReport,
  WeeklyRouteDay,
} from '../types/ecotrack';

export const ASSETS = {
  sarahAvatar: '/src/assets/images/sarah_avatar_1795876097950.jpg',
  oakridgeNeighborhood: '/src/assets/images/oakridge_neighborhood_1795876099066.jpg',
  cityRouteMap: '/src/assets/images/city_route_map_1795876100005.jpg',
  driverMarcus: '/src/assets/images/driver_marcus_1795876100816.jpg',
  wasteEvidence: '/src/assets/images/waste_evidence_1795876100519.jpg',
};

export const INITIAL_SECTORS: SectorOption[] = [
  {
    id: 'oakridge-4',
    name: 'Oakridge Sector 4, Metro City',
    zoneCode: 'Zone #14 · EcoHub Fast-Track',
    cleanScore: '98.4%',
    nextCollectionDay: 'Tomorrow, 09:00 AM',
  },
  {
    id: 'pinecrest-2',
    name: 'Pinecrest Ward 2, Metro City',
    zoneCode: 'Zone #08 · Civic North',
    cleanScore: '96.9%',
    nextCollectionDay: 'Thu, 08:30 AM',
  },
  {
    id: 'green-meadows',
    name: 'Green Meadows District, Metro City',
    zoneCode: 'Zone #11 · Central Route',
    cleanScore: '97.8%',
    nextCollectionDay: 'Fri, 10:00 AM',
  },
];

export const WEEKLY_ROUTE_DAYS: WeeklyRouteDay[] = [
  {
    day: 'Mon',
    type: 'Organic',
    icon: 'compost',
    timeWindow: '07:30 AM - 10:30 AM',
    notes: 'Green compostable bin curbside by 07:15 AM',
  },
  {
    day: 'Tue',
    type: 'No pickup',
    icon: 'remove',
    isResting: true,
    timeWindow: 'Street sweeping only',
    notes: 'Keep curb clear between 08:00 AM and 10:00 AM',
  },
  {
    day: 'Wed',
    type: 'Recycle',
    icon: 'recycling',
    isActive: true,
    timeWindow: '09:00 AM - 11:30 AM',
    notes: 'Plastics, rinsed containers, paper & cardboard',
  },
  {
    day: 'Thu',
    type: 'No pickup',
    icon: 'remove',
    isResting: true,
    timeWindow: 'Maintenance day',
    notes: 'Special bulk pickup bookings available',
  },
  {
    day: 'Fri',
    type: 'General',
    icon: 'delete',
    timeWindow: '08:00 AM - 11:00 AM',
    notes: 'Standard grey municipal waste carts',
  },
];

export const INITIAL_REPORTS: WasteReport[] = [
  {
    id: '#WM-8492',
    category: 'Illegal Dumping',
    address: '4th Cross Ave, Oakridge Sector 4',
    coordinates: '37.7749° N, 122.4194° W',
    description: 'Clean-up crew dispatched to 4th Cross Ave for dumped contractor bags.',
    isUrgent: false,
    photoUrl: ASSETS.wasteEvidence,
    status: 'In Progress',
    priority: 'Medium',
    timestampLabel: '2h ago',
    pointsAwarded: 50,
  },
  {
    id: '#WM-8319',
    category: 'Plastic Waste',
    address: '124 Birchwood Lane, Sector 4',
    coordinates: '37.7761° N, 122.4182° W',
    description: 'Overflowing public recycling kiosk near Oakridge Transit Stop.',
    isUrgent: false,
    photoUrl: ASSETS.oakridgeNeighborhood,
    status: 'Resolved',
    priority: 'Standard',
    timestampLabel: '3 days ago',
    pointsAwarded: 50,
  },
];

export const INITIAL_PICKUPS: ScheduledPickup[] = [
  {
    id: '#EP-8841',
    title: 'Bulk Recyclables & E-Waste',
    dateLabel: 'Fri, Oct 25',
    dayShort: 'Fri',
    dayNumber: '25',
    timeWindow: '01:00 PM – 04:00 PM',
    address: 'Apt 4B, Green Meadows Residency',
    zoneLabel: 'Serviceable Zone #14 (EcoHub Fast-Track)',
    status: 'Pending Crew Assignment',
    estimatedWeightKg: 18,
    items: {
      recyclables: 3,
      ewaste: 1,
      furniture: 0,
    },
    instructions: 'Ring apartment buzzer #4B upon arrival',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    title: 'EcoTruck #ET-14 is 14 mins away',
    body: 'Marcus Vance is approaching Pinecrest Ave for pickup #PK-9042.',
    timeAgo: 'Just now',
    unread: true,
    icon: 'local_shipping',
    targetScreen: 'pickup-tracking',
  },
  {
    id: 'n-2',
    title: 'Crew Dispatched for #WM-8492',
    body: 'Municipal cleanup team assigned to 4th Cross Ave dumping report.',
    timeAgo: '2h ago',
    unread: true,
    icon: 'assignment_late',
    targetScreen: 'reports',
  },
  {
    id: 'n-3',
    title: '+50 EcoPoints Credited',
    body: 'Bi-weekly pickup verified (14.2 kg collected) by Driver #12.',
    timeAgo: 'Yesterday',
    unread: false,
    icon: 'stars',
    targetScreen: 'profile',
  },
];

export const RECYCLING_RULES: RecyclingRule[] = [
  {
    id: 'plastics',
    category: 'Plastics & Containers',
    binColor: 'Blue Bin',
    icon: 'recycling',
    accepted: ['PET #1 bottles', 'HDPE #2 detergent jugs', 'Clean yogurt tubs', 'Clear food clamshells'],
    avoid: ['Plastic grocery films', 'Styrofoam foam trays', 'Soiled takeout boxes'],
    purityTip: 'Rinsing containers prevents food residue contamination and increases batch purity up to 90%.',
  },
  {
    id: 'ewaste',
    category: 'E-Waste & Batteries',
    binColor: 'Special Pickup / Drop Hub',
    icon: 'devices',
    accepted: ['Microwaves & small appliances', 'Laptops, cables & chargers', 'Lithium battery packs'],
    avoid: ['Broken CRT screens in curbside bins', 'Loose batteries in general waste'],
    purityTip: 'Book a free doorstep special pickup so certified technicians recover precious metals safely.',
  },
  {
    id: 'organic',
    category: 'Organic & Yard Trim',
    binColor: 'Green Bin',
    icon: 'compost',
    accepted: ['Fruit & vegetable scraps', 'Coffee grounds & paper filters', 'Leaves, twigs & grass clippings'],
    avoid: ['Treated lumber', 'Pet waste bags', 'Synthetic compostable cutlery'],
    purityTip: 'Line kitchen caddies with certified paper bags to keep municipal compost nutrient-rich.',
  },
  {
    id: 'paper',
    category: 'Paper & Cardboard',
    binColor: 'Blue Bin',
    icon: 'inventory_2',
    accepted: ['Flattened shipping boxes', 'Newspapers & office paper', 'Clean paperboard cereal boxes'],
    avoid: ['Greasy pizza box bottoms', 'Wax-coated beverage cartons', 'Shredded confetti'],
    purityTip: 'Flatten corrugated boxes and remove heavy packing tape so automated sorters process them cleanly.',
  },
];
