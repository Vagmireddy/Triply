// Shared TypeScript types for TRIPLY

export interface User {
  id: string;
  name: string;
  email: string;
  profileImage?: string;
  preferredCurrency: string;
  createdAt: string;
  hasPassword?: boolean;
  authProviders?: string[];
  preferences?: TravelPreference;
  _count?: { trips: number; savedPlaces: number };
}

export interface TravelPreference {
  id: string;
  preferredTravelStyle: string[];
  preferredBudget: string;
  preferredCurrency: string;
}

export interface WeatherInfo {
  tempC: number;
  condition: string;
  description: string;
  humidity: number;
  windKmh: number;
  source: 'openweather' | 'demo';
  forecast: { day: string; tempC: number; condition: string }[];
}

export interface Destination {
  id: string;
  name: string;
  country: string;
  region?: string;
  description: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  category: string;
  estimatedDailyBudget: number;
  bestTimeToVisit?: string;
  attractions?: Attraction[];
  weather?: WeatherInfo;
  similarDestinations?: Destination[];
  _count?: { trips: number; attractions: number };
}

export interface GlobalDestinationCandidate {
  externalId: string;
  name: string;
  country: string;
  region: string;
  description: string;
  imageUrl: string;
  category: string;
  estimatedDailyBudget: number;
  latitude: number;
  longitude: number;
  bestTimeToVisit: string;
  source: 'google' | 'wikipedia' | 'nominatim';
}

export interface RecommendedPlace {
  id: string;
  name: string;
  category: string;
  section?: 'attraction' | 'dining' | 'experience';
  description: string;
  reviewSummary?: string;
  photoUrl: string;
  rating: number;
  ratingCount?: number;
  estimatedCost: number;
  duration: string;
  latitude: number;
  longitude: number;
  address?: string;
  googleMapsUri?: string;
  googleReviewsUri?: string;
  googlePhotosUri?: string;
  source: 'db' | 'google' | 'wikipedia';
}

export interface Attraction {
  id: string;
  destinationId: string;
  name: string;
  description: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  category: string;
  estimatedCost: number;
  destination?: Destination;
}

export type TripStatus = 'DRAFT' | 'UPCOMING' | 'ONGOING' | 'COMPLETED';
export type TravelType = 'SOLO' | 'COUPLE' | 'FAMILY' | 'FRIENDS' | 'GROUP';
export type Accommodation = 'BUDGET' | 'MID_RANGE' | 'LUXURY';

export interface Trip {
  id: string;
  userId: string;
  name: string;
  destinationId: string;
  destination: Destination;
  startLocation: string;
  startDate: string;
  endDate: string;
  travellerCount: number;
  travelType: TravelType;
  travelStyle: string[];
  transportation: string[];
  accommodation: Accommodation;
  totalBudget: number;
  currency: string;
  status: TripStatus;
  notes?: string;
  createdAt: string;
  itineraryDays?: ItineraryDay[];
  expenses?: Expense[];
  _count?: { itineraryDays: number; expenses: number };
}

export interface ItineraryDay {
  id: string;
  tripId: string;
  date: string;
  dayNumber: number;
  title: string;
  activities: ItineraryActivity[];
}

export interface ItineraryActivity {
  id: string;
  itineraryDayId: string;
  attractionId?: string;
  attraction?: Attraction;
  title: string;
  description?: string;
  startTime?: string;
  endTime?: string;
  estimatedCost?: number;
  orderIndex: number;
  notes?: string;
  activityType: string;
}

export interface Expense {
  id: string;
  tripId: string;
  category: string;
  description: string;
  amount: number;
  currency: string;
  expenseDate: string;
  createdAt: string;
}

export interface SavedPlace {
  id: string;
  userId: string;
  destinationId?: string;
  attractionId?: string;
  destination?: Destination;
  attraction?: Attraction;
  createdAt: string;
}

export type NotificationType = 'TRIP_REMINDER' | 'BUDGET_ALERT' | 'ITINERARY_UPDATE' | 'GENERAL';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export type ExpenseCategory =
  | 'Transportation'
  | 'Accommodation'
  | 'Food'
  | 'Activities'
  | 'Shopping'
  | 'Miscellaneous';

export type DestinationCategory =
  | 'Beaches'
  | 'Mountains'
  | 'Adventure'
  | 'Cultural'
  | 'Nature'
  | 'City Breaks'
  | 'Historical';
