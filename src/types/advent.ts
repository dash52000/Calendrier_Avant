export type OrnamentType = 'star' | 'bauble' | 'lantern' | 'gift';

export type OrnamentHue = 'copper' | 'gold' | 'frost' | 'emerald';

export interface OrnamentPosition {
  day: number;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  type: OrnamentType;
  hue: OrnamentHue;
}

export interface DaySurprise {
  day: number;
  imageUrl?: string;
  imageIsHeic?: boolean;
  videoUrl?: string;
  text?: string;
  voucherText?: string;
  hasContent: boolean;
}

export interface AdventProfile {
  id: string;
  name: string;
  treeImageUrl: string;
  treeImageIsHeic?: boolean;
  treeFallbackIndex: number;
  isCustomDriveTree: boolean;
  days: Record<number, DaySurprise>;
  loaded: boolean;
}

export type ReactionId = 'heart' | 'magic' | 'joy' | 'star';

export interface ProfileProgress {
  openedDays: number[];
  redeemedVouchers: Record<number, string>; // day -> ISO timestamp
  reactions?: Record<number, ReactionId>;
  notes?: Record<number, string>;
}

export interface AppSettings {
  activeProfileId: string | null;
  soundEnabled: boolean;
  musicBoxEnabled: boolean;
  nightDimmerEnabled: boolean;
  previewUnlocked: boolean;
  simulatedDay: number | null;
  customApiKey: string;
  customRootFolderId: string;
  configSignature?: string;
  forceDemo?: boolean;
}

export type DayState = 'locked' | 'available' | 'opened';

export type DataSourceMode = 'demo' | 'drive';
