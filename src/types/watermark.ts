export type ServiceType = 'midweek' | 'sunday' | 'event';

export type OrganizationType = 'campus' | 'cellChurch';

export interface Campus {
  id: string;
  name: string;
  cityLabel: string;
  address: string;
  sundayAddress?: string;
  midweekAddress?: string;
  hasMidweek?: boolean;
  /** `false` keeps the campus out of the Sunday bulk-export default selection (it can still be ticked manually). */
  hasSunday?: boolean;
  sundayServices?: string[];
  country?: string;
  region?: string;
  active: boolean;
}

export interface CellChurch {
  id: string;
  name: string;
  cityLabel: string;
  address: string;
  active: boolean;
}

export type EventAlign = 
  | 'top-left' | 'top-center' | 'top-right'
  | 'center-left' | 'center-center' | 'center-right'
  | 'bottom-left' | 'bottom-center' | 'bottom-right'
  | 'left' | 'center' | 'right'
  | 'top' | 'bottom';

export interface WatermarkPayload {
  serviceType: ServiceType;
  topic: string;
  campusName: string;
  cityLabel: string;
  address: string;
  serviceName?: string;
  eventLogoUrl?: string;
  eventBgColor?: string;
  eventLogoScale?: number;
  isCellChurch?: boolean;
  eventAlign?: EventAlign;
  eventBoxColor?: string;
  eventUnclipTop?: boolean;
  /** Special Event only: draw the event box above the tile. Defaults to true. */
  eventShowTopBox?: boolean;
  eventLogoOffsetX?: number;
  eventLogoOffsetY?: number;
}

export interface WatermarkRenderResult {
  portraitBlob: Blob;
  landscapeBlob: Blob;
  portraitPreviewUrl: string;
  landscapePreviewUrl: string;
}
