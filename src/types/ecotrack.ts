export type TabScreen = 'home' | 'reports' | 'pickups' | 'recycling' | 'profile';
export type SubScreen = 'report-waste' | 'pickup-tracking';
export type ScreenView = TabScreen | SubScreen;

export type WasteCategory =
  | 'Household Waste'
  | 'Plastic Waste'
  | 'E-Waste'
  | 'Construction Waste'
  | 'Organic Waste'
  | 'Illegal Dumping';

export interface WasteReport {
  id: string;
  reportCode?: string;
  category: WasteCategory;
  address: string;
  coordinates: string;
  description: string;
  isUrgent: boolean;
  photoUrl: string;
  status: 'In Progress' | 'Dispatched' | 'Resolved';
  priority: 'Emergency' | 'Medium' | 'Standard';
  timestampLabel: string;
  pointsAwarded: number;
}

export interface ScheduledPickup {
  id: string;
  pickupCode?: string;
  title: string;
  dateLabel: string;
  dayShort: string;
  dayNumber: string;
  timeWindow: string;
  address: string;
  zoneLabel: string;
  status: 'In Progress' | 'Confirmed' | 'Pending Crew Assignment' | 'Cancelled';
  estimatedWeightKg: number;
  items: {
    recyclables: number;
    ewaste: number;
    furniture: number;
  };
  instructions?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeAgo: string;
  unread: boolean;
  icon: string;
  targetScreen?: ScreenView;
}

export interface SectorOption {
  id: string;
  name: string;
  zoneCode: string;
  cleanScore: string;
  nextCollectionDay: string;
}

export interface WeeklyRouteDay {
  day: string;
  type: string;
  icon: string;
  isActive?: boolean;
  isResting?: boolean;
  timeWindow: string;
  notes: string;
}

export interface RecyclingRule {
  id: string;
  category: string;
  binColor: string;
  icon: string;
  accepted: string[];
  avoid: string[];
  purityTip: string;
}
