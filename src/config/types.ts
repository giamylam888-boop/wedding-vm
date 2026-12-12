// Toàn bộ thiết kế thiệp được lưu dưới dạng dữ liệu có cấu trúc (JSON) theo schema dưới đây.
// Bản nháp: weddings.draft_config — Bản công khai: weddings.published_config.

export type Align = 'left' | 'center' | 'right' | 'justify';

export interface TextStyle {
  font?: string; // tên font family
  size?: number; // px (base, mobile)
  sizeDesktop?: number; // px trên desktop (tùy chọn)
  weight?: number;
  letterSpacing?: number; // em
  lineHeight?: number;
  align?: Align;
  transform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  color?: string;
  italic?: boolean;
  opacity?: number; // 0..1
  shadow?: string; // CSS text-shadow
}

export interface TextField {
  text: string;
  hidden?: boolean;
  style?: TextStyle;
}

export interface ImageRef {
  url: string;
  alt?: string;
  focalX?: number; // 0..100 (%)
  focalY?: number;
  focalXMobile?: number;
  focalYMobile?: number;
  zoom?: number; // 1..3
  brightness?: number; // 100 = gốc
  contrast?: number;
  saturate?: number;
  blur?: number; // px
  aspect?: string; // 'auto' | '1/1' | '3/4' | '4/5' | '16/9' ...
}

export type AnimationName =
  | 'none'
  | 'fadeIn'
  | 'fadeUp'
  | 'blurReveal'
  | 'watercolorReveal'
  | 'zoomSoft';

export interface SectionStyle {
  bg?: string;
  bgImage?: ImageRef | null;
  overlayColor?: string;
  overlayOpacity?: number; // 0..1
  textColor?: string;
  accentColor?: string; // nút, icon
  buttonTextColor?: string;
  decorColor?: string; // họa tiết
  iconColor?: string;
  paddingY?: number;
  paddingX?: number;
  marginY?: number;
  maxWidth?: number;
  radius?: number;
  borderWidth?: number;
  borderColor?: string;
  shadow?: 'none' | 'soft' | 'medium';
  align?: Align;
  opacity?: number;
  decoration?: 'none' | 'corners' | 'top' | 'bottom' | 'both';
  animation?: AnimationName;
  animDuration?: number; // giây
  animDelay?: number; // giây
  imageMask?: 'none' | 'arch' | 'circle' | 'rounded' | 'soft';
}

export type SectionType =
  | 'hero'
  | 'couple'
  | 'events'
  | 'countdown'
  | 'timeline'
  | 'quote'
  | 'album'
  | 'wishes'
  | 'rsvp'
  | 'gift'
  | 'thankyou'
  | 'custom';

export interface BaseSection<T extends SectionType, D> {
  id: string;
  type: T;
  name: string;
  hidden?: boolean;
  style: SectionStyle;
  data: D;
}

// ---------- HERO ----------
export interface HeroLayer {
  id: string;
  field: TextField;
  x: number; // % theo chiều ngang (tâm)
  y: number; // % theo chiều dọc (tâm)
  xMobile?: number;
  yMobile?: number;
  maxWidth?: number; // % chiều rộng
  locked?: boolean;
}
export interface HeroData {
  image: ImageRef | null;
  heightVh: number; // chiều cao (vh)
  fadeBottom: number; // 0..60 (% chiều cao vùng hòa tan)
  fadeEdges: boolean;
  overlayColor: string;
  overlayOpacity: number;
  layers: HeroLayer[];
}

// ---------- COUPLE ----------
export interface Person {
  photo: ImageRef | null;
  role: TextField; // "Cô dâu" / "Chú rể"
  fullName: TextField;
  nickname: TextField;
  family: TextField;
  intro: TextField;
}
export type CoupleLayout = 'side' | 'alternate' | 'polaroid' | 'editorial' | 'arch' | 'floral';
export interface CoupleData {
  title: TextField;
  layout: CoupleLayout;
  bride: Person;
  groom: Person;
  groomFirst: boolean;
  connector: TextField; // "&"
}

// ---------- EVENTS ----------
export interface WeddingEvent {
  id: string;
  name: TextField; // tên buổi lễ
  date: string; // YYYY-MM-DD
  lunar: TextField; // ngày âm lịch (tùy chọn)
  weekday: TextField; // thứ (tự động nếu để trống)
  welcomeTime: string; // HH:mm
  partyTime: string; // HH:mm
  venueName: TextField;
  hall: TextField;
  address: TextField;
  image: ImageRef | null;
  mapUrl: string;
  directions: TextField;
  showMapEmbed: boolean;
  durationHours: number;
}
export interface EventsData {
  title: TextField;
  subtitle: TextField;
  events: WeddingEvent[];
  showCalendar: boolean;
  calendarDate: string; // ngày đánh dấu trên lịch
  calendarTitle: TextField;
  labels: { welcome: string; party: string; map: string; directions: string; save: string };
}

// ---------- COUNTDOWN ----------
export interface CountdownData {
  title: TextField;
  message: TextField;
  target: string; // YYYY-MM-DDTHH:mm (giờ địa phương theo timezone)
  timezone: string; // IANA, vd Asia/Ho_Chi_Minh
  layout: 'inline' | 'cards' | 'circles' | 'minimal';
  numberStyle: TextStyle;
  labelStyle: TextStyle;
  labels: { days: string; hours: string; minutes: string; seconds: string };
  doneMessage: TextField;
}

// ---------- TIMELINE ----------
export type TimelineIconName =
  | 'envelope'
  | 'bouquet'
  | 'camera'
  | 'rings'
  | 'champagne'
  | 'dinner'
  | 'mic'
  | 'music'
  | 'cake'
  | 'heart'
  | 'car'
  | 'church'
  | 'gift'
  | 'dress';
export interface TimelineItem {
  id: string;
  time: string;
  title: string;
  description: string;
  icon: TimelineIconName;
  customIcon?: string; // URL ảnh nền trong suốt
}
export interface TimelineData {
  title: TextField;
  subtitle: TextField;
  layout: 'vertical' | 'horizontal' | 'zigzag';
  items: TimelineItem[];
  timeStyle: TextStyle;
  itemTitleStyle: TextStyle;
  descStyle: TextStyle;
}

// ---------- QUOTE ----------
export interface QuoteData {
  quote: TextField;
  author: TextField;
  ornament: 'none' | 'flowers' | 'branch' | 'heart';
}

// ---------- ALBUM ----------
export interface AlbumPhoto {
  id: string;
  image: ImageRef;
  caption?: string;
}
export type AlbumMode = 'carousel' | 'slideshow' | 'editorial' | 'masonry' | 'polaroid' | 'film';
export interface AlbumData {
  title: TextField;
  subtitle: TextField;
  mode: AlbumMode;
  photos: AlbumPhoto[];
  coverId?: string;
  aspect: string; // '3/4' | '4/5' | '1/1' | '16/9' | 'auto'
  gap: number;
  autoplay: boolean;
  intervalSec: number;
  showArrows: boolean;
  showDots: boolean;
  showCaptions: boolean;
}

// ---------- WISHES ----------
export interface WishesData {
  title: TextField;
  subtitle: TextField;
  display: 'cards' | 'editorial';
  namePlaceholder: string;
  messagePlaceholder: string;
  buttonText: string;
  thankYou: string;
  pendingNote: string;
}

// ---------- RSVP ----------
export interface RsvpData {
  title: TextField;
  subtitle: TextField;
  yesLabel: string;
  noLabel: string;
  askPhone: boolean;
  askChildren: boolean;
  askVegetarian: boolean;
  maxCompanions: number;
  buttonText: string;
  successYes: string;
  successNo: string;
  closedMessage: string;
}

// ---------- GIFT ----------
export interface GiftAccount {
  id: string;
  label: string; // "Mừng cưới cô dâu"
  avatar: ImageRef | null;
  holder: string;
  bank: string;
  number: string;
  qr: ImageRef | null;
  enabled: boolean;
}
export interface GiftData {
  title: TextField;
  message: TextField;
  displayMode: 'inline' | 'popup';
  buttonText: string;
  accounts: GiftAccount[];
}

// ---------- THANK YOU ----------
export interface ThankYouData {
  image: ImageRef | null;
  message: TextField;
  signature: TextField;
  footerNote: TextField;
}

// ---------- CUSTOM (thành phần tự do) ----------
export type ElementType =
  | 'heading'
  | 'paragraph'
  | 'text'
  | 'image'
  | 'album'
  | 'button'
  | 'divider'
  | 'illustration'
  | 'flower'
  | 'icon'
  | 'countdown'
  | 'timeline'
  | 'calendar'
  | 'map'
  | 'rsvp'
  | 'guestbook'
  | 'qr'
  | 'audio'
  | 'spacer';

export interface ElementBox {
  width: number; // % (10..100)
  align: 'left' | 'center' | 'right';
  rotate: number; // độ
  opacity: number; // 0..1
  offsetX: number; // px
  offsetY: number; // px
  marginY: number; // px
  hidden?: boolean;
  locked?: boolean;
  zIndex?: number;
}

export interface CanvasElement {
  id: string;
  type: ElementType;
  box: ElementBox;
  text?: TextField;
  image?: ImageRef | null;
  images?: AlbumPhoto[];
  href?: string;
  variant?: string; // biến thể minh họa / divider / icon
  color?: string;
  date?: string; // calendar / countdown target
  timezone?: string;
  address?: string;
  qrText?: string;
  audioUrl?: string;
  height?: number;
  items?: TimelineItem[];
}
export interface CustomData {
  elements: CanvasElement[];
}

export type Section =
  | BaseSection<'hero', HeroData>
  | BaseSection<'couple', CoupleData>
  | BaseSection<'events', EventsData>
  | BaseSection<'countdown', CountdownData>
  | BaseSection<'timeline', TimelineData>
  | BaseSection<'quote', QuoteData>
  | BaseSection<'album', AlbumData>
  | BaseSection<'wishes', WishesData>
  | BaseSection<'rsvp', RsvpData>
  | BaseSection<'gift', GiftData>
  | BaseSection<'thankyou', ThankYouData>
  | BaseSection<'custom', CustomData>;

export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>;

// ---------- THEME / FONTS ----------
export interface Theme {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  background: string;
  text: string;
  button?: string;
  buttonText?: string;
  icon?: string;
  decor?: string;
}

export interface CustomFont {
  family: string;
  url: string;
  format: 'truetype' | 'opentype' | 'woff' | 'woff2';
  weight?: number;
  vietnameseOk?: boolean;
}

export interface GlobalFonts {
  heading: string;
  body: string;
  script: string;
  baseSize: number;
}

// ---------- ENVELOPE (Section 00) ----------
export interface EnvelopeConfig {
  enabled: boolean;
  background: string;
  paperColor: string;
  paperTexture: 'linen' | 'cotton' | 'smooth';
  linerColor: string;
  sealColor: string;
  sealShape: 'heart' | 'circle' | 'flower';
  initials: string;
  initialsColor: string;
  showFlowers: boolean;
  hint: TextField;
  letterColor: string;
  title: TextField; // Thiệp mời trao tay
  invitePrefix: TextField; // Trân trọng kính mời
  guestFallback: string; // tên khi mở link chung
  guestStyle: TextStyle;
  inviteLine: TextField; // Đến tham dự lễ cưới...
  couple: TextField;
  date: TextField;
  cta: TextField;
  effect: 'classic' | 'fade' | 'instant';
  speed: number; // 0.6..2 hệ số thời gian
}

export interface MusicConfig {
  url: string;
  name: string;
  enabled: boolean;
  loop: boolean;
  volume: number; // 0..1
  fadeMs: number;
  showButton: boolean;
}

export interface SeoConfig {
  title: string;
  description: string;
  favicon: string;
  ogImage: string;
  shareTitle: string;
  shareDescription: string;
}

export interface AnimationToggles {
  envelope: boolean;
  letterReveal: boolean;
  fadeIn: boolean;
  fadeUp: boolean;
  blurReveal: boolean;
  parallax: boolean;
  watercolorReveal: boolean;
  floatingFlowers: boolean;
  smoothScroll: boolean;
  imageCrossfade: boolean;
}

export interface WeddingConfig {
  schemaVersion: 1;
  couple: { bride: string; groom: string; date: string; time: string; timezone: string };
  theme: Theme;
  fonts: GlobalFonts;
  customFonts: CustomFont[];
  envelope: EnvelopeConfig;
  music: MusicConfig;
  sections: Section[];
  seo: SeoConfig;
  animations: AnimationToggles;
  rsvp: { deadline: string | null }; // ISO datetime hoặc null
  wishes: { moderation: boolean };
  /** Mẫu tin nhắn mời cưới (dùng trong trang Khách mời). Biến: {guest} {link} {bride} {groom} {date} */
  inviteMessage: string;
}

export interface GuestInvite {
  displayName: string;
  salutation: string;
  invitedCount: number;
  token: string;
  rsvp?: {
    attending: boolean;
    companions: number;
    children: number;
    vegetarian: number;
    note: string;
    name: string;
    phone: string;
  } | null;
}
