import type {
  AlbumData,
  CanvasElement,
  CountdownData,
  CoupleData,
  CustomData,
  ElementType,
  EventsData,
  GiftData,
  HeroData,
  Person,
  QuoteData,
  RsvpData,
  Section,
  SectionStyle,
  SectionType,
  TextField,
  TextStyle,
  ThankYouData,
  TimelineData,
  TimelineItem,
  WeddingConfig,
  WeddingEvent,
  WishesData,
} from './types';
import { PRESET_THEMES } from './themes';
import { uid } from '../lib/id';
import { lunarText } from '../lib/lunar';

export const DEMO = {
  bride: 'Gia Mỹ',
  groom: 'Bảo Việt',
  date: '2027-02-21',
  time: '11:00',
  venue: 'Gold Valley',
  timezone: 'Asia/Ho_Chi_Minh',
};

export const tf = (text: string, style?: TextStyle, hidden = false): TextField => ({ text, style, hidden });

const S = {
  script: (size: number, extra: TextStyle = {}): TextStyle => ({ font: 'Great Vibes', size, weight: 400, lineHeight: 1.15, ...extra }),
  serif: (size: number, extra: TextStyle = {}): TextStyle => ({ font: 'Cormorant Garamond', size, weight: 500, ...extra }),
  sans: (size: number, extra: TextStyle = {}): TextStyle => ({ font: 'Be Vietnam Pro', size, weight: 400, ...extra }),
  label: (size = 11, extra: TextStyle = {}): TextStyle => ({
    font: 'Be Vietnam Pro',
    size,
    weight: 500,
    letterSpacing: 0.28,
    transform: 'uppercase',
    ...extra,
  }),
};
export const STYLE_PRESETS = S;

const baseStyle = (extra: SectionStyle = {}): SectionStyle => ({
  paddingY: 72,
  paddingX: 24,
  maxWidth: 720,
  align: 'center',
  animation: 'fadeUp',
  animDuration: 0.9,
  animDelay: 0,
  decoration: 'none',
  overlayOpacity: 0,
  ...extra,
});

const person = (role: string, name: string, family: string): Person => ({
  photo: null,
  role: tf(role, S.label(11)),
  fullName: tf(name, S.script(40)),
  nickname: tf('', S.serif(18, { italic: true }), true),
  family: tf(family, S.sans(14, { lineHeight: 1.7 })),
  intro: tf('', S.serif(18, { italic: true, lineHeight: 1.6 }), true),
});

export function defaultTimelineItems(): TimelineItem[] {
  const t = (time: string, title: string, icon: TimelineItem['icon'], description = ''): TimelineItem => ({
    id: uid(),
    time,
    title,
    icon,
    description,
  });
  return [
    t('10:30', 'Đón khách', 'envelope'),
    t('10:45', 'Chụp Photobooth', 'camera'),
    t('11:00', 'Làm lễ', 'rings'),
    t('11:20', 'Nâng ly chúc mừng', 'champagne'),
    t('11:30', 'Khai tiệc', 'dinner'),
    t('12:00', 'Giao lưu', 'mic'),
    t('12:30', 'Cắt bánh cưới', 'cake'),
    t('12:45', 'Tung hoa', 'bouquet'),
    t('13:30', 'Tiễn khách', 'heart'),
  ];
}

export function defaultEvent(name = 'Tiệc cưới'): WeddingEvent {
  return {
    id: uid(),
    name: tf(name, S.label(12)),
    date: DEMO.date,
    lunar: tf(lunarText(DEMO.date), S.serif(16, { italic: true })),
    weekday: tf('', S.label(12)),
    welcomeTime: '10:30',
    partyTime: DEMO.time,
    venueName: tf(DEMO.venue, S.serif(26, { weight: 600 })),
    hall: tf('', S.sans(14)),
    address: tf('', S.sans(14, { lineHeight: 1.6 })),
    image: null,
    mapUrl: '',
    directions: tf('', S.sans(13, { lineHeight: 1.6, italic: true }), true),
    showMapEmbed: false,
    durationHours: 3,
  };
}

export function sectionData(type: SectionType): Section['data'] {
  switch (type) {
    case 'hero':
      return {
        image: null,
        heightVh: 92,
        fadeBottom: 34,
        fadeEdges: true,
        overlayColor: '#000000',
        overlayOpacity: 0.12,
        layers: [
          { id: uid(), field: tf('OUR HAPPY WEDDING DAY', S.label(12, { color: '#FFFFFF', letterSpacing: 0.42 })), x: 50, y: 60 },
          {
            id: uid(),
            field: tf(`${DEMO.bride} & ${DEMO.groom}`, S.script(50, { color: '#FFFFFF', sizeDesktop: 84, lineHeight: 1.05, shadow: '0 2px 18px rgba(0,0,0,.18)' })),
            x: 50,
            y: 71,
            maxWidth: 92,
          },
          { id: uid(), field: tf('21 . 02 . 2027', S.serif(20, { color: '#FFFFFF', letterSpacing: 0.3 })), x: 50, y: 85 },
        ],
      } satisfies HeroData;
    case 'couple':
      return {
        title: tf('Cô dâu & Chú rể', S.script(42)),
        layout: 'arch',
        bride: person('Cô dâu', DEMO.bride, ''),
        groom: person('Chú rể', DEMO.groom, ''),
        groomFirst: false,
        connector: tf('&', S.script(48)),
      } satisfies CoupleData;
    case 'events':
      return {
        title: tf('Save the date', S.script(46)),
        subtitle: tf('Trân trọng kính mời bạn đến chung vui cùng gia đình chúng mình', S.serif(18, { italic: true })),
        events: [defaultEvent()],
        showCalendar: true,
        calendarDate: DEMO.date,
        calendarTitle: tf('Tháng 02 · 2027', S.label(12)),
        labels: { welcome: 'Đón khách', party: 'Khai tiệc', map: 'Xem bản đồ', directions: 'Chỉ đường', save: 'Lưu vào lịch' },
      } satisfies EventsData;
    case 'countdown':
      return {
        title: tf('Đếm ngược đến ngày vui', S.script(40)),
        message: tf('Từng ngày trôi qua, chúng mình lại gần nhau thêm một chút.', S.serif(18, { italic: true })),
        target: `${DEMO.date}T${DEMO.time}`,
        timezone: DEMO.timezone,
        layout: 'cards',
        numberStyle: S.serif(44, { weight: 500 }),
        labelStyle: S.label(10),
        labels: { days: 'Ngày', hours: 'Giờ', minutes: 'Phút', seconds: 'Giây' },
        doneMessage: tf('Hôm nay là ngày chúng mình thành đôi!', S.script(40)),
      } satisfies CountdownData;
    case 'timeline':
      return {
        title: tf('Lịch trình ngày vui', S.script(42)),
        subtitle: tf('', S.serif(18, { italic: true }), true),
        layout: 'vertical',
        items: defaultTimelineItems(),
        timeStyle: S.serif(22, { weight: 600 }),
        itemTitleStyle: S.sans(15, { weight: 500 }),
        descStyle: S.sans(13),
      } satisfies TimelineData;
    case 'quote':
      return {
        quote: tf('“Vừa hay mùa hoa nở, cũng là mùa mình thành đôi.”', S.serif(26, { italic: true, lineHeight: 1.45 })),
        author: tf('', S.label(11), true),
        ornament: 'flowers',
      } satisfies QuoteData;
    case 'album':
      return {
        title: tf('Khoảnh khắc của chúng mình', S.script(42)),
        subtitle: tf('', S.serif(18, { italic: true }), true),
        mode: 'carousel',
        photos: [],
        aspect: '3/4',
        gap: 12,
        autoplay: true,
        intervalSec: 4,
        showArrows: true,
        showDots: true,
        showCaptions: true,
      } satisfies AlbumData;
    case 'wishes':
      return {
        title: tf('Gửi đôi lời thương', S.script(42)),
        subtitle: tf('Mỗi lời chúc là một món quà nhỏ chúng mình sẽ giữ mãi.', S.serif(18, { italic: true })),
        display: 'cards',
        namePlaceholder: 'Tên của bạn',
        messagePlaceholder: 'Lời chúc gửi cô dâu & chú rể…',
        buttonText: 'Gửi lời chúc',
        thankYou: 'Cảm ơn bạn đã gửi lời chúc thật ấm áp!',
        pendingNote: 'Lời chúc sẽ hiển thị sau khi cô dâu chú rể xem qua.',
      } satisfies WishesData;
    case 'rsvp':
      return {
        title: tf('Hẹn gặp bạn trong ngày vui của chúng mình', S.script(38, { lineHeight: 1.2 })),
        subtitle: tf('Bạn vui lòng xác nhận để chúng mình chuẩn bị chu đáo nhất nhé.', S.serif(18, { italic: true })),
        yesLabel: 'Rất vui được tham dự',
        noLabel: 'Rất tiếc không thể tham dự',
        askPhone: true,
        askChildren: true,
        askVegetarian: true,
        maxCompanions: 10,
        buttonText: 'Gửi xác nhận',
        successYes: 'Cảm ơn bạn! Hẹn gặp bạn trong ngày vui nhé.',
        successNo: 'Cảm ơn bạn đã báo cho chúng mình. Mong sớm gặp lại bạn!',
        closedMessage: 'Thời hạn xác nhận tham dự đã kết thúc. Bạn vui lòng liên hệ trực tiếp cô dâu chú rể nhé.',
      } satisfies RsvpData;
    case 'gift':
      return {
        title: tf('Gửi chút yêu thương', S.script(42)),
        message: tf(
          'Sự hiện diện của bạn là món quà ý nghĩa nhất đối với chúng mình. Nếu muốn gửi thêm một chút yêu thương, bạn có thể gửi lời chúc qua những món quà nhỏ dưới đây.',
          S.serif(18, { italic: true, lineHeight: 1.6 }),
        ),
        displayMode: 'popup',
        buttonText: 'Gửi quà cưới',
        accounts: [
          { id: uid(), label: 'Mừng cưới cô dâu', avatar: null, holder: '', bank: '', number: '', qr: null, enabled: true },
          { id: uid(), label: 'Mừng cưới chú rể', avatar: null, holder: '', bank: '', number: '', qr: null, enabled: true },
        ],
      } satisfies GiftData;
    case 'thankyou':
      return {
        image: null,
        message: tf(
          'Cảm ơn bạn vì đã là một phần trong câu chuyện của chúng mình.\n\nHẹn gặp bạn vào một ngày xuân thật đẹp, ngày chúng mình chính thức gọi nhau là gia đình.',
          S.serif(20, { italic: true, lineHeight: 1.6 }),
        ),
        signature: tf(`${DEMO.bride} & ${DEMO.groom}`, S.script(46)),
        footerNote: tf('Made with love · 2027', S.label(10)),
      } satisfies ThankYouData;
    case 'custom':
      return { elements: [newElement('heading'), newElement('paragraph')] } satisfies CustomData;
  }
}

const SECTION_NAMES: Record<SectionType, string> = {
  hero: 'Ảnh bìa',
  couple: 'Cô dâu & Chú rể',
  events: 'Ngày cưới & Địa điểm',
  countdown: 'Đếm ngược',
  timeline: 'Lịch trình',
  quote: 'Love Quote',
  album: 'Album ảnh',
  wishes: 'Lời chúc',
  rsvp: 'Xác nhận tham dự',
  gift: 'Quà cưới',
  thankyou: 'Lời cảm ơn',
  custom: 'Section trống',
};
export const sectionLabel = (t: SectionType) => SECTION_NAMES[t];

export function newSection(type: SectionType, name?: string): Section {
  const styleByType: Partial<Record<SectionType, SectionStyle>> = {
    hero: baseStyle({ paddingY: 0, paddingX: 0, maxWidth: 0, animation: 'fadeIn', animDuration: 1.4 }),
    quote: baseStyle({ paddingY: 64, bg: 'var(--c-soft)', animation: 'watercolorReveal', decoration: 'both' }),
    events: baseStyle({ decoration: 'corners' }),
    countdown: baseStyle({ bg: 'var(--c-soft)' }),
    rsvp: baseStyle({ maxWidth: 560 }),
    wishes: baseStyle({ maxWidth: 760 }),
    gift: baseStyle({ maxWidth: 640, decoration: 'corners' }),
    thankyou: baseStyle({ paddingY: 0, paddingX: 0, maxWidth: 0, animation: 'fadeIn' }),
    album: baseStyle({ maxWidth: 1080, paddingX: 0 }),
  };
  return {
    id: uid('s'),
    type,
    name: name || SECTION_NAMES[type],
    hidden: false,
    style: styleByType[type] || baseStyle(),
    data: sectionData(type),
  } as Section;
}

export function newElement(type: ElementType): CanvasElement {
  const box = { width: 100, align: 'center' as const, rotate: 0, opacity: 1, offsetX: 0, offsetY: 0, marginY: 12 };
  const el: CanvasElement = { id: uid('e'), type, box };
  switch (type) {
    case 'heading':
      el.text = tf('Tiêu đề', S.script(42));
      break;
    case 'paragraph':
      el.text = tf('Viết đôi dòng thật dịu dàng ở đây…', S.serif(18, { italic: true, lineHeight: 1.6 }));
      break;
    case 'text':
      el.text = tf('NHÃN NHỎ', S.label(11));
      break;
    case 'image':
      el.image = null;
      el.box.width = 80;
      el.variant = 'rounded';
      break;
    case 'album':
      el.images = [];
      break;
    case 'button':
      el.text = tf('Xem thêm', S.label(12, { color: '#FFFFFF' }));
      el.href = '';
      el.box.width = 60;
      break;
    case 'divider':
      el.variant = 'floral';
      el.box.width = 60;
      break;
    case 'illustration':
    case 'flower':
      el.variant = type === 'flower' ? 'peony' : 'branch';
      el.box.width = 40;
      break;
    case 'icon':
      el.variant = 'heart';
      el.box.width = 16;
      break;
    case 'countdown':
      el.date = `${DEMO.date}T${DEMO.time}`;
      el.timezone = DEMO.timezone;
      break;
    case 'timeline':
      el.items = defaultTimelineItems().slice(0, 4);
      break;
    case 'calendar':
      el.date = DEMO.date;
      el.box.width = 80;
      break;
    case 'map':
      el.address = '';
      el.height = 280;
      break;
    case 'qr':
      el.qrText = '';
      el.box.width = 40;
      break;
    case 'audio':
      el.audioUrl = '';
      el.text = tf('Bài hát của chúng mình', S.serif(16, { italic: true }));
      break;
    case 'spacer':
      el.height = 40;
      break;
    case 'rsvp':
    case 'guestbook':
      break;
  }
  return el;
}

export const ELEMENT_LABELS: Record<ElementType, string> = {
  heading: 'Tiêu đề',
  paragraph: 'Đoạn văn',
  text: 'Chữ',
  image: 'Hình ảnh',
  album: 'Album ảnh',
  button: 'Nút bấm',
  divider: 'Đường phân cách',
  illustration: 'Hình minh họa',
  flower: 'Hoa màu nước',
  icon: 'Icon',
  countdown: 'Đếm ngược',
  timeline: 'Timeline',
  calendar: 'Lịch',
  map: 'Bản đồ',
  rsvp: 'Form RSVP',
  guestbook: 'Sổ lưu bút',
  qr: 'Mã QR',
  audio: 'Âm thanh',
  spacer: 'Khoảng trống',
};

export function defaultConfig(): WeddingConfig {
  const theme = PRESET_THEMES[0];
  return {
    schemaVersion: 1,
    couple: { bride: DEMO.bride, groom: DEMO.groom, date: DEMO.date, time: DEMO.time, timezone: DEMO.timezone },
    theme: { ...theme },
    fonts: { heading: 'Cormorant Garamond', body: 'Be Vietnam Pro', script: 'Great Vibes', baseSize: 16 },
    customFonts: [],
    envelope: {
      enabled: true,
      background: '#F6EEE8',
      paperColor: '#FFFDF9',
      paperTexture: 'linen',
      linerColor: '#F3CED6',
      sealColor: '#E7A9B6',
      sealShape: 'heart',
      initials: 'M & V',
      initialsColor: '#FFF5F7',
      showFlowers: true,
      hint: tf('Chạm để mở thư', S.label(11)),
      letterColor: '#FFFFFF',
      title: tf('Thiệp mời trao tay', S.script(34)),
      invitePrefix: tf('Trân trọng kính mời', S.label(11)),
      guestFallback: 'Quý khách',
      guestStyle: S.serif(28, { weight: 600 }),
      inviteLine: tf('Đến tham dự lễ cưới và chung vui cùng', S.serif(17, { italic: true })),
      couple: tf(`${DEMO.bride} & ${DEMO.groom}`, S.script(40)),
      date: tf('Chủ Nhật · 21.02.2027', S.label(12)),
      cta: tf('Chi tiết thư mời', S.label(12, { color: '#FFFFFF' })),
      effect: 'classic',
      speed: 1,
    },
    music: { url: '', name: '', enabled: true, loop: true, volume: 0.6, fadeMs: 1800, showButton: true },
    sections: [
      newSection('hero'),
      newSection('quote'),
      newSection('couple'),
      newSection('events'),
      newSection('countdown'),
      newSection('timeline'),
      newSection('album'),
      newSection('rsvp'),
      newSection('wishes'),
      newSection('gift'),
      newSection('thankyou'),
    ],
    seo: {
      title: `${DEMO.bride} & ${DEMO.groom} · 21.02.2027`,
      description: 'Trân trọng kính mời bạn đến chung vui trong ngày cưới của chúng mình.',
      favicon: '',
      ogImage: '',
      shareTitle: `Thiệp cưới ${DEMO.bride} & ${DEMO.groom}`,
      shareDescription: 'Chủ Nhật, 21.02.2027 · Gold Valley',
    },
    animations: {
      envelope: true,
      letterReveal: true,
      fadeIn: true,
      fadeUp: true,
      blurReveal: true,
      parallax: true,
      watercolorReveal: true,
      floatingFlowers: true,
      smoothScroll: true,
      imageCrossfade: true,
    },
    rsvp: { deadline: null },
    wishes: { moderation: true },
    inviteMessage:
      'Thân gửi {guest},\n\nChúng mình là {bride} & {groom}. Chúng mình rất vui được mời {guest} đến chung vui trong ngày cưới {date}.\n\nThiệp mời của {guest} ở đây nhé: {link}\n\nRất mong được gặp {guest}! ♡',
  };
}

/** Bổ sung các trường mới/thiếu cho config cũ để luôn an toàn khi render. */
export function normalizeConfig(raw: unknown): WeddingConfig {
  const def = defaultConfig();
  if (!raw || typeof raw !== 'object') return def;
  const c = raw as Partial<WeddingConfig>;
  return {
    ...def,
    ...c,
    couple: { ...def.couple, ...(c.couple || {}) },
    theme: { ...def.theme, ...(c.theme || {}) },
    fonts: { ...def.fonts, ...(c.fonts || {}) },
    customFonts: c.customFonts || [],
    envelope: { ...def.envelope, ...(c.envelope || {}) },
    music: { ...def.music, ...(c.music || {}) },
    seo: { ...def.seo, ...(c.seo || {}) },
    animations: { ...def.animations, ...(c.animations || {}) },
    rsvp: { ...def.rsvp, ...(c.rsvp || {}) },
    wishes: { ...def.wishes, ...(c.wishes || {}) },
    inviteMessage: typeof c.inviteMessage === 'string' ? c.inviteMessage : def.inviteMessage,
    sections: Array.isArray(c.sections) ? (c.sections.filter((s) => s && s.type && s.data) as Section[]) : def.sections,
  };
}

export const ALL_SECTION_TYPES: SectionType[] = [
  'hero',
  'couple',
  'events',
  'countdown',
  'timeline',
  'quote',
  'album',
  'wishes',
  'rsvp',
  'gift',
  'thankyou',
  'custom',
];
