export type SeasonId = 'spring' | 'autumn' | 'halloween' | 'classic';
export type TvSectionId = 'classics' | 'signatures' | 'filter_tea' | 'pastry';
export type QrPresetId = 'kbzhu' | 'wifi' | 'tips' | 'hidden';

export interface TechCard {
  cupSize?: string;
  espresso?: string;
  milk?: string;
  syrup?: string;
  steps?: string;
}

export interface TvMenuItem {
  id: string;
  section: TvSectionId;
  name: string;
  note?: string;
  singleSize?: string;
  price250?: number;
  price350?: number;
  singlePrice?: number;
  image?: string;
  spotlight?: boolean;
  tags?: string[];
  available: boolean;
  techCard?: TechCard;
}

export interface AddonItem {
  id: string;
  name: string;
  priceText: string;
}

export interface MorningComboConfig {
  badge: string;
  title: string;
  description: string;
  hours: string;
  price: number;
  regularPrice: number;
}

export interface SeasonThemeClasses {
  pageBg: string;
  headerBorder: string;
  surfaceCard: string;
  rowBorder: string;
  rowHover: string;
  sectionDivider: string;
  primaryText: string;
  mutedText: string;
  accentText: string;
  accentUnderline: string;
  primaryButton: string;
  scrimAccentText: string;
  drawerBg: string;
  drawerBorder: string;
  drawerSubBg: string;
  inputBg: string;
  checkboxAccent: string;
}

export interface SeasonContentOverride {
  menuNavLabel?: string;
  visualNavLabel?: string;
  spotlightBadge?: string;
  footerSeasonLabel?: string;
  heroImage?: string;
  heroTag?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  sectionTitles?: Record<TvSectionId, string>;
  sectionUnits?: Record<TvSectionId, string>;
  addonsTitle?: string;
  addons?: AddonItem[];
  houseBeans?: {
    espresso: string;
    filterLabel: string;
    filter: string;
  };
}

export interface GalleryImageOption {
  url: string;
  label: string;
}

export const GALLERY_IMAGES: GalleryImageOption[] = [
  { url: '/src/assets/images/spring_hero_bar_1796108964307.jpg', label: 'Весенний бар' },
  { url: '/src/assets/images/spring_matcha_elderflower_1796108965296.jpg', label: 'Матча-тоник бузина' },
  { url: '/src/assets/images/spring_sakura_latte_1796108965212.jpg', label: 'Латте сакура' },
  { url: '/src/assets/images/spring_yuzu_basil_1796108965917.jpg', label: 'Эспрессо-тоник юдзу' },
  { url: '/src/assets/images/spring_pastry_pistachio_1796108966238.jpg', label: 'Фисташковый круассан' },
  { url: '/src/assets/images/autumn_hero_bar_1796103074035.jpg', label: 'Осенний бар' },
  { url: '/src/assets/images/autumn_pumpkin_latte_1796103075017.jpg', label: 'Тыквенный латте' },
  { url: '/src/assets/images/autumn_maple_raf_1796103074835.jpg', label: 'Кленовый раф' },
  { url: '/src/assets/images/autumn_seabuckthorn_tea_1796103075582.jpg', label: 'Облепиховый чай' },
  { url: '/src/assets/images/autumn_pastry_tart_1796103076568.jpg', label: 'Яблочный тарт' },
  { url: '/src/assets/images/halloween_hero_bar_1796103226665.jpg', label: 'Хэллоуин бар' },
  { url: '/src/assets/images/halloween_black_latte_1796103227520.jpg', label: 'Чёрный кунжут' },
  { url: '/src/assets/images/halloween_pumpkin_jack_1796103227238.jpg', label: 'Тыква «Джек»' },
  { url: '/src/assets/images/halloween_blood_orange_1796103227864.jpg', label: 'Кровавый апельсин' },
  { url: '/src/assets/images/halloween_pastry_dark_1796103227968.jpg', label: 'Чёрный круассан' },
  { url: '/src/assets/images/hero_espresso_bar_1796101788257.jpg', label: 'Классический бар' },
  { url: '/src/assets/images/drink_flat_white_1796101788267.jpg', label: 'Флэт уайт' },
  { url: '/src/assets/images/drink_signature_citrus_1796101789699.jpg', label: 'Цитрусовый тоник' },
  { url: '/src/assets/images/drink_filter_v60_1796101789135.jpg', label: 'Воронка V60' },
  { url: '/src/assets/images/drink_iced_matcha_1796101788839.jpg', label: 'Айс-матча' },
  { url: '/src/assets/images/pastry_croissant_cardamom_1796101789891.jpg', label: 'Круассан и кардамон' },
];

export interface SeasonConfig {
  id: SeasonId;
  label: string;
  menuNavLabel: string;
  visualNavLabel: string;
  spotlightBadge: string;
  footerSeasonLabel: string;
  defaultDark: boolean;
  heroImage: string;
  heroTag: string;
  heroTitle: string;
  heroSubtitle: string;
  sectionTitles: Record<TvSectionId, string>;
  sectionUnits: Record<TvSectionId, string>;
  addonsTitle: string;
  addons: AddonItem[];
  houseBeans: {
    espresso: string;
    filterLabel: string;
    filter: string;
  };
  morningCombo: MorningComboConfig;
  items: TvMenuItem[];
  theme: SeasonThemeClasses;
}

export const SEASONS: Record<SeasonId, SeasonConfig> = {
  spring: {
    id: 'spring',
    label: 'Весна',
    menuNavLabel: 'Весеннее меню',
    visualNavLabel: 'Витрина сезона',
    spotlightBadge: 'Весеннее обновление',
    footerSeasonLabel: 'Весеннее меню · 08:00–22:00',
    defaultDark: false,
    heroImage: '/src/assets/images/spring_hero_bar_1796108964307.jpg',
    heroTag: 'Весенняя коллекция напитков',
    heroTitle: 'Цветы сакуры, матча и свежие ягоды',
    heroSubtitle: 'Тоники на цитрусах и травах, лёгкая цветочная обжарка и фисташковая выпечка',
    sectionTitles: {
      classics: '01. Классический кофе',
      signatures: '02. Весенняя карта',
      filter_tea: '03. Фильтр, матча и чай',
      pastry: '04. Весенняя выпечка',
    },
    sectionUnits: {
      classics: '250 / 350 мл',
      signatures: '300–350 мл',
      filter_tea: '250 / 450 мл',
      pastry: 'с 08:00',
    },
    addonsTitle: 'Растительное молоко и добавки',
    addons: [
      { id: 'oat', name: 'Овсяное / Банановое молоко', priceText: '+60 ₽' },
      { id: 'nut', name: 'Миндальное / Фисташковое молоко', priceText: '+70 ₽' },
      { id: 'shot', name: 'Дополнительный эспрессо', priceText: '+70 ₽' },
      { id: 'syrup', name: 'Цветочный сироп (бузина, лаванда, роза)', priceText: '+50 ₽' },
      { id: 'decaf', name: 'Зерно без кофеина (Декаф)', priceText: '0 ₽' },
    ],
    houseBeans: {
      espresso: 'Бразилия Можиана · Молочный шоколад, миндаль, тростниковый сахар',
      filterLabel: 'Фильтр весны:',
      filter: 'Эфиопия Иргачефф · Цветки жасмина, бергамот, белый персик',
    },
    morningCombo: {
      badge: 'Утренний комбо',
      title: 'Капучино 250 мл + круассан',
      description: 'Классический капучино на свежей обжарке и хрустящий французский круассан из утренней печи',
      hours: 'Ежедневно 08:00–11:00',
      price: 490,
      regularPrice: 550,
    },
    items: [
      { id: 'espresso', section: 'classics', name: 'Эспрессо', note: 'Двойная порция', singleSize: '60 мл', singlePrice: 210, available: true },
      { id: 'americano', section: 'classics', name: 'Американо', price250: 240, price350: 290, available: true },
      { id: 'flat-white', section: 'classics', name: 'Флэт Уайт', note: 'Двойной эспрессо, бархатное молоко', singleSize: '220 мл', singlePrice: 320, available: true },
      { id: 'cappuccino', section: 'classics', name: 'Капучино', price250: 290, price350: 360, available: true },
      { id: 'latte', section: 'classics', name: 'Латте', singleSize: '350 мл', singlePrice: 350, available: true },
      { id: 'raf-vanilla', section: 'classics', name: 'Ванильный раф', note: 'Натуральная ваниль и сливки', singleSize: '300 мл', singlePrice: 380, available: true },

      {
        id: 'matcha-elderflower-tonic',
        section: 'signatures',
        name: 'Матча-тоник с бузиной',
        note: 'Церемониальный матча Удзи, тоник, цветок бузины, лайм',
        singleSize: '350 мл',
        singlePrice: 420,
        image: '/src/assets/images/spring_matcha_elderflower_1796108965296.jpg',
        spotlight: true,
        tags: ['Со льдом', 'Хит весны'],
        available: true,
      },
      {
        id: 'sakura-blossom-latte',
        section: 'signatures',
        name: 'Латте «Цветущая сакура»',
        note: 'Миндальное молоко, пюре вишни, пудра сакуры',
        singleSize: '300 мл',
        singlePrice: 410,
        image: '/src/assets/images/spring_sakura_latte_1796108965212.jpg',
        spotlight: true,
        tags: ['На миндальном'],
        available: true,
      },
      {
        id: 'yuzu-basil-espresso-tonic',
        section: 'signatures',
        name: 'Эспрессо-тоник Юдзу и базилик',
        note: 'Сочный цитрус юдзу, зелёный базилик, двойной эспрессо',
        singleSize: '350 мл',
        singlePrice: 410,
        image: '/src/assets/images/spring_yuzu_basil_1796108965917.jpg',
        spotlight: true,
        tags: ['Со льдом'],
        available: true,
      },
      {
        id: 'lavender-honey-raf',
        section: 'signatures',
        name: 'Лавандово-медовый раф',
        note: 'Цветки лаванды, цветочный мёд, нежные сливки',
        singleSize: '300 мл',
        singlePrice: 400,
        available: true,
      },

      {
        id: 'filter-v60',
        section: 'filter_tea',
        name: 'Воронка V60 · Эфиопия Иргачефф',
        note: 'Жасмин, бергамот, белый персик',
        singleSize: '300 мл',
        singlePrice: 370,
        image: '/src/assets/images/drink_filter_v60_1796101789135.jpg',
        spotlight: true,
        tags: ['Светлая обжарка'],
        available: true,
      },
      { id: 'batch-brew', section: 'filter_tea', name: 'Фильтр дня (Batch Brew)', note: 'Колумбия Уила · Готов сразу на баре', price250: 240, price350: 290, available: true },
      { id: 'iced-strawberry-matcha', section: 'filter_tea', name: 'Айс-матча Клубника и мята', note: 'Ягодное пюре, овсяное молоко, свежая мята', singleSize: '320 мл', singlePrice: 430, tags: ['Со льдом', 'Овсяное'], available: true },
      { id: 'pistachio-orange-ice-latte', section: 'filter_tea', name: 'Айс-латте Фисташка и апельсин', note: 'Фисташковая паста, цедра апельсина, эспрессо', singleSize: '320 мл', singlePrice: 420, tags: ['Со льдом'], available: true },
      { id: 'jasmine-pear-oolong', section: 'filter_tea', name: 'Жасминовый улун с грушей', singleSize: '450 мл', singlePrice: 350, tags: ['Чайник'], available: true },
      { id: 'chamomile-rhubarb-lemonade', section: 'filter_tea', name: 'Ромашковый лимонад с ревенем', singleSize: '350 мл', singlePrice: 340, tags: ['Без кофеина'], available: true },

      {
        id: 'pistachio-raspberry-croissant',
        section: 'pastry',
        name: 'Фисташковый круассан с малиной',
        note: 'Хрустящее тесто, фисташковый крем, сублимированная малина',
        singleSize: '125 г',
        singlePrice: 360,
        image: '/src/assets/images/spring_pastry_pistachio_1796108966238.jpg',
        spotlight: true,
        tags: ['Утренняя выпечка'],
        available: true,
      },
      { id: 'strawberry-basil-tartlet', section: 'pastry', name: 'Тарталетка с клубникой и базиликом', note: 'Ванильный крем дипломат, свежие ягоды', singleSize: '130 г', singlePrice: 390, available: true },
      { id: 'lemon-poppy-cake', section: 'pastry', name: 'Лимонный кекс с маком', singleSize: '140 г', singlePrice: 310, available: true },
      { id: 'cardamom-bun', section: 'pastry', name: 'Шведская булка с кардамоном', singleSize: '120 г', singlePrice: 290, available: true },
    ],
    theme: {
      pageBg: 'bg-[#F6F7F2] dark:bg-[#121814]',
      headerBorder: 'border-[#DCE2D4] dark:border-[#27332A]',
      surfaceCard: 'bg-[#EBEFE6] dark:bg-[#19211B] border-[#D8E0D0] dark:border-[#2B382F]',
      rowBorder: 'border-[#DCE2D4] dark:border-[#27332A]',
      rowHover: 'hover:bg-[#EBEFE6]/80 dark:hover:bg-[#1B241E]/80',
      sectionDivider: 'border-[#18211B] dark:border-[#76C893]',
      primaryText: 'text-[#18211B] dark:text-[#F2F5EE]',
      mutedText: 'text-[#5B6B60] dark:text-[#9BB0A1]',
      accentText: 'text-[#2A6B49] dark:text-[#76C893]',
      accentUnderline: 'decoration-[#2A6B49] dark:decoration-[#76C893]',
      primaryButton: 'bg-[#2A6B49] hover:bg-[#205439] dark:bg-[#76C893] dark:hover:bg-[#5EB67D] text-white dark:text-[#0F1B14]',
      scrimAccentText: 'text-[#A7E8BD]',
      drawerBg: 'bg-[#FCFDF9] dark:bg-[#171F1A]',
      drawerBorder: 'border-[#D8E0D0] dark:border-[#2B382F]',
      drawerSubBg: 'bg-[#F6F7F2] dark:bg-[#121814]',
      inputBg: 'bg-[#F6F7F2] dark:bg-[#121814] border-[#CBD4C1] dark:border-[#324036]',
      checkboxAccent: 'accent-[#2A6B49]',
    },
  },

  autumn: {
    id: 'autumn',
    label: 'Осень',
    menuNavLabel: 'Осеннее меню',
    visualNavLabel: 'Витрина сезона',
    spotlightBadge: 'Напиток осеннего сезона',
    footerSeasonLabel: 'Осеннее меню · 08:00–22:00',
    defaultDark: true,
    heroImage: '/src/assets/images/autumn_hero_bar_1796103074035.jpg',
    heroTag: 'Осенняя коллекция напитков',
    heroTitle: 'Согревающий кофе и пряная выпечка',
    heroSubtitle: 'Домашняя карамель, печёная тыква, дикая облепиха и свежая обжарка каждый вторник',
    sectionTitles: {
      classics: '01. Классический кофе',
      signatures: '02. Осенняя карта',
      filter_tea: '03. Фильтр, чай и какао',
      pastry: '04. Осенняя выпечка',
    },
    sectionUnits: {
      classics: '250 / 350 мл',
      signatures: '300 мл',
      filter_tea: '250 / 450 мл',
      pastry: 'с 08:00',
    },
    addonsTitle: 'Молоко и осенние добавки',
    addons: [
      { id: 'oat', name: 'Овсяное / Банановое молоко', priceText: '+60 ₽' },
      { id: 'nut', name: 'Миндальное / Кокосовое молоко', priceText: '+70 ₽' },
      { id: 'shot', name: 'Дополнительный эспрессо', priceText: '+70 ₽' },
      { id: 'syrup', name: 'Пряный сироп (клён, корица, ваниль)', priceText: '+50 ₽' },
      { id: 'decaf', name: 'Зерно без кофеина (Декаф)', priceText: '0 ₽' },
    ],
    houseBeans: {
      espresso: 'Бразилия Можиана · Жареный фундук, тёмный шоколад, карамель',
      filterLabel: 'Фильтр сезона:',
      filter: 'Коста-Рика Тарразу · Печёное яблоко, тростниковый сахар, миндаль',
    },
    morningCombo: {
      badge: 'Утренний комбо',
      title: 'Капучино 250 мл + тарт или круассан',
      description: 'Тёплый сливочный капучино и свежая утренняя выпечка с корицей или маслом',
      hours: 'Ежедневно 08:00–11:00',
      price: 490,
      regularPrice: 550,
    },
    items: [
      { id: 'espresso', section: 'classics', name: 'Эспрессо', note: 'Двойная порция', singleSize: '60 мл', singlePrice: 210, available: true },
      { id: 'americano', section: 'classics', name: 'Американо', price250: 240, price350: 290, available: true },
      { id: 'flat-white', section: 'classics', name: 'Флэт Уайт', note: 'Двойной эспрессо, бархатное молоко', singleSize: '220 мл', singlePrice: 320, available: true },
      { id: 'cappuccino', section: 'classics', name: 'Капучино', price250: 290, price350: 360, available: true },
      { id: 'latte', section: 'classics', name: 'Латте', singleSize: '350 мл', singlePrice: 350, available: true },
      { id: 'raf-vanilla', section: 'classics', name: 'Ванильный раф', note: 'Натуральная ваниль и сливки', singleSize: '300 мл', singlePrice: 380, available: true },

      {
        id: 'pumpkin-spiced-latte',
        section: 'signatures',
        name: 'Тыквенно-пряный латте',
        note: 'Пюре запечённой тыквы, корица, мускатный орех',
        singleSize: '300 мл',
        singlePrice: 410,
        image: '/src/assets/images/autumn_pumpkin_latte_1796103075017.jpg',
        spotlight: true,
        tags: ['Хит осени'],
        available: true,
      },
      {
        id: 'maple-pecan-raf',
        section: 'signatures',
        name: 'Кленовый раф с пеканом',
        note: 'Канадский кленовый сироп, урбеч пекана, сливки',
        singleSize: '300 мл',
        singlePrice: 430,
        image: '/src/assets/images/autumn_maple_raf_1796103074835.jpg',
        spotlight: true,
        tags: ['Осеннее меню'],
        available: true,
      },
      { id: 'latte-fig-cardamom', section: 'signatures', name: 'Латте Инжир и кардамон', note: 'Домашний соус из тёмного инжира, зелёный кардамон', singleSize: '300 мл', singlePrice: 410, tags: ['Согревающий'], available: true },
      { id: 'seabuckthorn-bumble', section: 'signatures', name: 'Тёплый облепиховый бамбл', note: 'Апельсиновый фреш, дикая облепиха, эспрессо', singleSize: '300 мл', singlePrice: 420, available: true },

      {
        id: 'filter-v60',
        section: 'filter_tea',
        name: 'Воронка V60 · Коста-Рика',
        note: 'Печёное яблоко, карамель, миндаль',
        singleSize: '300 мл',
        singlePrice: 370,
        image: '/src/assets/images/drink_filter_v60_1796101789135.jpg',
        spotlight: true,
        tags: ['Урожай сезона'],
        available: true,
      },
      { id: 'batch-brew', section: 'filter_tea', name: 'Фильтр дня (Batch Brew)', note: 'Колумбия Уила · Готов сразу на баре', price250: 240, price350: 290, available: true },
      {
        id: 'seabuckthorn-rosemary-tea',
        section: 'filter_tea',
        name: 'Облепиховый чай с розмарином',
        note: 'Дикая облепиха, апельсин, цветочный мёд',
        singleSize: '450 мл',
        singlePrice: 360,
        image: '/src/assets/images/autumn_seabuckthorn_tea_1796103075582.jpg',
        spotlight: true,
        tags: ['Без кофеина', 'Чайник'],
        available: true,
      },
      { id: 'masala-chai-latte', section: 'filter_tea', name: 'Пряный чай-латте Масала', note: 'Ассам, свежий имбирь, бадьян и гвоздика', singleSize: '300 мл', singlePrice: 370, available: true },
      { id: 'hot-matcha', section: 'filter_tea', name: 'Горячий матча-латте Удзи', singleSize: '250 мл', singlePrice: 380, tags: ['Овсяное'], available: true },
      { id: 'cocoa-salted-caramel', section: 'filter_tea', name: 'Какао 70% с солёной карамелью', singleSize: '300 мл', singlePrice: 360, tags: ['Без кофеина'], available: true },

      {
        id: 'apple-pear-tart',
        section: 'pastry',
        name: 'Яблочно-грушевый тарт с корицей',
        note: 'Карамелизованные яблоки на песочном тесте',
        singleSize: '140 г',
        singlePrice: 370,
        image: '/src/assets/images/autumn_pastry_tart_1796103076568.jpg',
        spotlight: true,
        tags: ['Тёплая подача'],
        available: true,
      },
      { id: 'croissant-classic', section: 'pastry', name: 'Французский круассан', note: 'Слоёное тесто на масле 82.5%', singleSize: '95 г', singlePrice: 260, available: true },
      { id: 'cardamom-bun', section: 'pastry', name: 'Шведская булка с кардамоном', singleSize: '120 г', singlePrice: 290, available: true },
      { id: 'carrot-pecan-cake', section: 'pastry', name: 'Морковный торт с пеканом', note: 'Пряный бисквит, крем-чиз, жареный орех', singleSize: '165 г', singlePrice: 420, available: true },
    ],
    theme: {
      pageBg: 'bg-[#F4EFE7] dark:bg-[#161210]',
      headerBorder: 'border-[#E0D5C5] dark:border-[#2C231D]',
      surfaceCard: 'bg-[#EAE1D4] dark:bg-[#201A16] border-[#DDD2C2] dark:border-[#302620]',
      rowBorder: 'border-[#E3D9CA] dark:border-[#2C231D]',
      rowHover: 'hover:bg-[#EAE1D4]/70 dark:hover:bg-[#231B16]/80',
      sectionDivider: 'border-[#1E1713] dark:border-[#DF8A43]',
      primaryText: 'text-[#1E1713] dark:text-[#F5EFE6]',
      mutedText: 'text-[#6E5D4F] dark:text-[#B3A394]',
      accentText: 'text-[#9E4722] dark:text-[#E89B54]',
      accentUnderline: 'decoration-[#9E4722] dark:decoration-[#DF8A43]',
      primaryButton: 'bg-[#9E4722] hover:bg-[#843A1B] dark:bg-[#DF8A43] dark:hover:bg-[#CE7A34] text-[#FAF6F0] dark:text-[#161210]',
      scrimAccentText: 'text-[#E89B54]',
      drawerBg: 'bg-[#FAF6F0] dark:bg-[#1C1613]',
      drawerBorder: 'border-[#DDD2C2] dark:border-[#302620]',
      drawerSubBg: 'bg-[#F4EFE7] dark:bg-[#161210]',
      inputBg: 'bg-[#F4EFE7] dark:bg-[#161210] border-[#D4C7B4] dark:border-[#362B24]',
      checkboxAccent: 'accent-[#C46B2B]',
    },
  },

  halloween: {
    id: 'halloween',
    label: 'Хэллоуин',
    menuNavLabel: 'Хэллоуин-меню',
    visualNavLabel: 'Ночная витрина',
    spotlightBadge: 'Выбор ночи Хэллоуина',
    footerSeasonLabel: 'Хэллоуин-выпуск · 08:00–23:00',
    defaultDark: true,
    heroImage: '/src/assets/images/halloween_hero_bar_1796103226665.jpg',
    heroTag: 'Специальный хэллоуин-выпуск',
    heroTitle: 'Угольный кофе, тыква и тёмная малина',
    heroSubtitle: 'Секретные соусы со специями, чёрный кунжут, красный апельсин и выпечка при свечах',
    sectionTitles: {
      classics: '01. Классический кофе',
      signatures: '02. Ночное и тыквенное',
      filter_tea: '03. Зелья, фильтр и какао',
      pastry: '04. Тёмная выпечка',
    },
    sectionUnits: {
      classics: '250 / 350 мл',
      signatures: '300–350 мл',
      filter_tea: '250 / 450 мл',
      pastry: 'лимитировано',
    },
    addonsTitle: 'Добавки и зелья к любому кофе',
    addons: [
      { id: 'oat', name: 'Овсяное / Банановое молоко', priceText: '+60 ₽' },
      { id: 'nut', name: 'Миндальное / Кокосовое молоко', priceText: '+70 ₽' },
      { id: 'charcoal', name: 'Кокосовый уголь (чёрная пенка)', priceText: '+40 ₽' },
      { id: 'syrup', name: 'Пряный сироп (тыква, клён, чили)', priceText: '+50 ₽' },
      { id: 'decaf', name: 'Зерно без кофеина (Декаф)', priceText: '0 ₽' },
    ],
    houseBeans: {
      espresso: 'Бразилия Можиана · Тёмный шоколад, жареный фундук, дымная карамель',
      filterLabel: 'Ночной фильтр:',
      filter: 'Кения Ньери · Чёрная смородина, ежевика, горький какао',
    },
    morningCombo: {
      badge: 'Комбо уикенда',
      title: 'Тыквенный латте + чёрный круассан',
      description: 'Пряный тыквенный латте «Джек» и фирменный угольный круассан с малиной',
      hours: 'Ежедневно 08:00–12:00',
      price: 650,
      regularPrice: 750,
    },
    items: [
      { id: 'espresso', section: 'classics', name: 'Эспрессо', note: 'Двойная порция', singleSize: '60 мл', singlePrice: 210, available: true },
      { id: 'americano', section: 'classics', name: 'Американо', price250: 240, price350: 290, available: true },
      { id: 'flat-white', section: 'classics', name: 'Флэт Уайт', note: 'Двойной эспрессо, бархатное молоко', singleSize: '220 мл', singlePrice: 320, available: true },
      { id: 'cappuccino', section: 'classics', name: 'Капучино', price250: 290, price350: 360, available: true },
      { id: 'latte', section: 'classics', name: 'Латте', singleSize: '350 мл', singlePrice: 350, available: true },
      { id: 'raf-vanilla', section: 'classics', name: 'Ванильный раф', note: 'Стручковая ваниль и сливки', singleSize: '300 мл', singlePrice: 380, available: true },

      {
        id: 'black-sesame-latte',
        section: 'signatures',
        name: 'Чёрный кунжутный латте',
        note: 'Кокосовый уголь, паста чёрного кунжута, ваниль',
        singleSize: '300 мл',
        singlePrice: 430,
        image: '/src/assets/images/halloween_black_latte_1796103227520.jpg',
        spotlight: true,
        tags: ['Хэллоуин-хит'],
        available: true,
      },
      {
        id: 'pumpkin-jack-latte',
        section: 'signatures',
        name: 'Тыквенный латте «Джек»',
        note: 'Печёная тыква, жжёная карамель, мускат и корица',
        singleSize: '300 мл',
        singlePrice: 410,
        image: '/src/assets/images/halloween_pumpkin_jack_1796103227238.jpg',
        spotlight: true,
        tags: ['Спецвыпуск'],
        available: true,
      },
      {
        id: 'blood-orange-bumble',
        section: 'signatures',
        name: 'Бамбл «Кровавый апельсин»',
        note: 'Сицилийский красный апельсин, гранат, эспрессо',
        singleSize: '350 мл',
        singlePrice: 420,
        image: '/src/assets/images/halloween_blood_orange_1796103227864.jpg',
        spotlight: true,
        tags: ['Со льдом'],
        available: true,
      },
      { id: 'burnt-chestnut-raf', section: 'signatures', name: 'Раф «Жжёный каштан»', note: 'Жареный каштан, морская соль, плотные сливки', singleSize: '300 мл', singlePrice: 420, available: true },

      { id: 'filter-v60', section: 'filter_tea', name: 'Воронка V60 · Ночной лот Кения', note: 'Чёрная смородина, ежевика, тёмный шоколад', singleSize: '300 мл', singlePrice: 370, available: true },
      { id: 'batch-brew', section: 'filter_tea', name: 'Фильтр дня (Batch Brew)', note: 'Колумбия Уила · Готов сразу на баре', price250: 240, price350: 290, available: true },
      {
        id: 'seabuckthorn-elixir',
        section: 'filter_tea',
        name: 'Облепиховый эликсир с бадьяном',
        note: 'Дикая облепиха, апельсин, розмарин и мёд',
        singleSize: '450 мл',
        singlePrice: 380,
        image: '/src/assets/images/autumn_seabuckthorn_tea_1796103075582.jpg',
        spotlight: true,
        tags: ['Без кофеина', 'Чайник'],
        available: true,
      },
      { id: 'cherry-hibiscus-potion', section: 'filter_tea', name: 'Вишнёвый эликсир с каркаде', note: 'Тёмная вишня, розовый перец и гвоздика', singleSize: '350 мл', singlePrice: 360, tags: ['Без кофеина'], available: true },
      { id: 'black-cocoa-matcha', section: 'filter_tea', name: 'Матча с чёрным какао', singleSize: '250 мл', singlePrice: 390, tags: ['На овсяном'], available: true },
      { id: 'midnight-hot-chocolate', section: 'filter_tea', name: 'Горячий шоколад «Полночь»', note: '70% тёмный шоколад, щепотка чили и корицы', singleSize: '250 мл', singlePrice: 380, tags: ['Без кофеина'], available: true },

      {
        id: 'charcoal-croissant',
        section: 'pastry',
        name: 'Чёрный круассан с малиной',
        note: 'Угольное слоёное тесто и ягодный конфитюр',
        singleSize: '115 г',
        singlePrice: 340,
        image: '/src/assets/images/halloween_pastry_dark_1796103227968.jpg',
        spotlight: true,
        tags: ['Лимитка'],
        available: true,
      },
      { id: 'raspberry-dark-tart', section: 'pastry', name: 'Тарт «Тёмная малина»', note: 'Малиновый ганаш с полосками горького шоколада', singleSize: '130 г', singlePrice: 380, available: true },
      { id: 'pumpkin-pecan-pie', section: 'pastry', name: 'Тыквенный пирог с пеканом', singleSize: '150 г', singlePrice: 390, available: true },
      { id: 'cardamom-bun', section: 'pastry', name: 'Шведская булка с кардамоном', singleSize: '120 г', singlePrice: 290, available: true },
    ],
    theme: {
      pageBg: 'bg-[#F3EEE7] dark:bg-[#0E0C10]',
      headerBorder: 'border-[#DED5C8] dark:border-[#292230]',
      surfaceCard: 'bg-[#E8E0D5] dark:bg-[#17131B] border-[#DAD0C3] dark:border-[#2E2534]',
      rowBorder: 'border-[#DFD6CA] dark:border-[#292230]',
      rowHover: 'hover:bg-[#E8E0D5]/70 dark:hover:bg-[#1E1824]/80',
      sectionDivider: 'border-[#17131B] dark:border-[#EA7328]',
      primaryText: 'text-[#17131B] dark:text-[#F4EFEA]',
      mutedText: 'text-[#665C6E] dark:text-[#A399AD]',
      accentText: 'text-[#B84A14] dark:text-[#F28D49]',
      accentUnderline: 'decoration-[#B84A14] dark:decoration-[#EA7328]',
      primaryButton: 'bg-[#B84A14] hover:bg-[#9E3E10] dark:bg-[#EA7328] dark:hover:bg-[#D4621D] text-[#FAF6F0] dark:text-[#0E0C10]',
      scrimAccentText: 'text-[#F28D49]',
      drawerBg: 'bg-[#FAF6F0] dark:bg-[#17131B]',
      drawerBorder: 'border-[#DDD3C5] dark:border-[#2E2534]',
      drawerSubBg: 'bg-[#F3EEE7] dark:bg-[#120F15]',
      inputBg: 'bg-[#F3EEE7] dark:bg-[#0E0C10] border-[#D4C7B4] dark:border-[#32293B]',
      checkboxAccent: 'accent-[#EA7328]',
    },
  },

  classic: {
    id: 'classic',
    label: 'Классика',
    menuNavLabel: 'Меню на ТВ',
    visualNavLabel: 'Витрина хитов',
    spotlightBadge: 'Рекомендуем попробовать',
    footerSeasonLabel: 'Открыто ежедневно · 08:00–22:00',
    defaultDark: true,
    heroImage: '/src/assets/images/hero_espresso_bar_1796101788257.jpg',
    heroTag: 'Свежая обжарка каждую неделю',
    heroTitle: 'Классика и авторские напитки',
    heroSubtitle: 'Эспрессо-бразилия и фильтр-эфиопия · Любой напиток на овсяном или миндальном молоке',
    sectionTitles: {
      classics: '01. Классический кофе',
      signatures: '02. Авторский кофе',
      filter_tea: '03. Фильтр, матча и чай',
      pastry: '04. Выпечка и десерты',
    },
    sectionUnits: {
      classics: '250 / 350 мл',
      signatures: '300–350 мл',
      filter_tea: '250 / 450 мл',
      pastry: 'с 08:00',
    },
    addonsTitle: 'Молоко и дополнения к любому напитку',
    addons: [
      { id: 'oat', name: 'Овсяное / Банановое молоко', priceText: '+60 ₽' },
      { id: 'nut', name: 'Миндальное / Кокосовое молоко', priceText: '+70 ₽' },
      { id: 'shot', name: 'Дополнительный эспрессо', priceText: '+70 ₽' },
      { id: 'syrup', name: 'Домашний сироп (ваниль, карамель)', priceText: '+50 ₽' },
      { id: 'decaf', name: 'Зерно без кофеина (Декаф)', priceText: '0 ₽' },
    ],
    houseBeans: {
      espresso: 'Бразилия Можиана · Тёмный шоколад, фундук, карамель',
      filterLabel: 'Фильтр:',
      filter: 'Эфиопия Гуджи · Бергамот, жасмин, белый персик',
    },
    morningCombo: {
      badge: 'Утренний комбо',
      title: 'Капучино 250 мл + круассан',
      description: 'Идеальное начало дня: классический капучино и хрустящий круассан на сливочном масле',
      hours: 'Ежедневно 08:00–11:00',
      price: 490,
      regularPrice: 550,
    },
    items: [
      { id: 'espresso', section: 'classics', name: 'Эспрессо', note: 'Двойная порция', singleSize: '60 мл', singlePrice: 210, available: true },
      { id: 'americano', section: 'classics', name: 'Американо', price250: 240, price350: 290, available: true },
      {
        id: 'flat-white',
        section: 'classics',
        name: 'Флэт Уайт',
        note: 'Двойной эспрессо, бархатное молоко',
        singleSize: '220 мл',
        singlePrice: 320,
        image: '/src/assets/images/drink_flat_white_1796101788267.jpg',
        spotlight: true,
        tags: ['Хит бара'],
        available: true,
      },
      { id: 'cappuccino', section: 'classics', name: 'Капучино', price250: 290, price350: 360, available: true },
      { id: 'latte', section: 'classics', name: 'Латте', singleSize: '350 мл', singlePrice: 350, available: true },
      { id: 'raf-vanilla', section: 'classics', name: 'Ванильный раф', note: 'Натуральная ваниль и сливки', singleSize: '300 мл', singlePrice: 380, available: true },

      {
        id: 'espresso-tonic-orange',
        section: 'signatures',
        name: 'Эспрессо-тоник Красный апельсин',
        note: 'Крафтовый тоник, сицилийский апельсин',
        singleSize: '350 мл',
        singlePrice: 390,
        image: '/src/assets/images/drink_signature_citrus_1796101789699.jpg',
        spotlight: true,
        tags: ['Со льдом', 'Сезонное'],
        available: true,
      },
      { id: 'raf-cedar-salt', section: 'signatures', name: 'Кедровый раф с морской солью', note: 'Урбеч из кедрового ореха, сливки', singleSize: '300 мл', singlePrice: 420, available: true },
      { id: 'bumble-ruby', section: 'signatures', name: 'Бамбл Грейпфрут', note: 'Свежевыжатый розовый грейпфрут, эспрессо', singleSize: '320 мл', singlePrice: 410, tags: ['Со льдом'], available: true },
      { id: 'latte-cardamom-fig', section: 'signatures', name: 'Латте Инжир и кардамон', note: 'Домашний инжирный соус, пряный кардамон', singleSize: '300 мл', singlePrice: 410, available: true },

      {
        id: 'filter-v60',
        section: 'filter_tea',
        name: 'Воронка V60 · Эфиопия Гуджи',
        note: 'Бергамот, жасмин, белый персик',
        singleSize: '300 мл',
        singlePrice: 370,
        image: '/src/assets/images/drink_filter_v60_1796101789135.jpg',
        spotlight: true,
        tags: ['Светлая обжарка'],
        available: true,
      },
      { id: 'batch-brew', section: 'filter_tea', name: 'Фильтр дня (Batch Brew)', note: 'Колумбия Уила · Готов на баре', price250: 240, price350: 290, available: true },
      {
        id: 'iced-matcha-oat',
        section: 'filter_tea',
        name: 'Айс-матча Церемониал',
        note: 'Чай Удзи на овсяном молоке',
        singleSize: '300 мл',
        singlePrice: 410,
        image: '/src/assets/images/drink_iced_matcha_1796101788839.jpg',
        spotlight: true,
        tags: ['Со льдом', 'Овсяное'],
        available: true,
      },
      { id: 'hot-matcha', section: 'filter_tea', name: 'Горячий матча-латте', singleSize: '250 мл', singlePrice: 380, tags: ['Овсяное'], available: true },
      { id: 'cocoa-craft', section: 'filter_tea', name: 'Ремесленное какао 70%', note: 'Какао-бобы Перу без сахара', singleSize: '300 мл', singlePrice: 340, tags: ['Без кофеина'], available: true },
      { id: 'tea-buckwheat', section: 'filter_tea', name: 'Гречишный чай Ку Цяо', singleSize: '450 мл', singlePrice: 320, tags: ['Без кофеина'], available: true },

      {
        id: 'croissant-classic',
        section: 'pastry',
        name: 'Французский круассан',
        note: 'Слоёное тесто на масле 82.5%',
        singleSize: '95 г',
        singlePrice: 260,
        image: '/src/assets/images/pastry_croissant_cardamom_1796101789891.jpg',
        spotlight: true,
        tags: ['Утренняя выпечка'],
        available: true,
      },
      { id: 'cardamom-bun', section: 'pastry', name: 'Шведская булка с кардамоном', singleSize: '120 г', singlePrice: 290, available: true },
      { id: 'san-sebastian', section: 'pastry', name: 'Баскский чизкейк', singleSize: '160 г', singlePrice: 420, available: true },
      { id: 'tart-lemon', section: 'pastry', name: 'Миндальный тарт с лимоном', singleSize: '130 г', singlePrice: 360, available: true },
    ],
    theme: {
      pageBg: 'bg-[#F4F3EF] dark:bg-[#111110]',
      headerBorder: 'border-[#E2E1DB] dark:border-[#242420]',
      surfaceCard: 'bg-[#EAE9E3] dark:bg-[#191917] border-[#DFDED7] dark:border-[#242420]',
      rowBorder: 'border-[#E4E3DD] dark:border-[#242420]',
      rowHover: 'hover:bg-[#EAE9E3]/60 dark:hover:bg-[#1B1B18]/70',
      sectionDivider: 'border-[#141413] dark:border-[#F5F4F0]',
      primaryText: 'text-[#141413] dark:text-[#F5F4F0]',
      mutedText: 'text-[#66655E] dark:text-[#9A9890]',
      accentText: 'text-[#8A5A22] dark:text-[#E2AA66]',
      accentUnderline: 'decoration-[#B87A34] dark:decoration-[#D49A56]',
      primaryButton: 'bg-[#D49A56] hover:bg-[#C08642] text-[#111110]',
      scrimAccentText: 'text-[#E2AA66]',
      drawerBg: 'bg-[#FFFFFF] dark:bg-[#171715]',
      drawerBorder: 'border-[#E2E2DC] dark:border-[#2A2A26]',
      drawerSubBg: 'bg-[#F7F7F5] dark:bg-[#131311]',
      inputBg: 'bg-[#F7F7F5] dark:bg-[#111110] border-[#DCDCD4] dark:border-[#2E2E29]',
      checkboxAccent: 'accent-[#B87A34]',
    },
  },
};

export interface QrPresetConfig {
  id: Exclude<QrPresetId, 'hidden'>;
  label: string;
  title: string;
  subtitle: string;
  defaultValue: string;
  placeholder: string;
}

export const QR_PRESETS: Record<Exclude<QrPresetId, 'hidden'>, QrPresetConfig> = {
  kbzhu: {
    id: 'kbzhu',
    label: 'КБЖУ и состав',
    title: 'Состав и КБЖУ',
    subtitle: 'Наведите камеру для аллергенов и калорийности',
    defaultValue: 'https://kromka.coffee/menu-info',
    placeholder: 'Ссылка на страницу с КБЖУ',
  },
  wifi: {
    id: 'wifi',
    label: 'Гостевой Wi-Fi',
    title: 'Wi-Fi в кофейне',
    subtitle: 'Сеть Kromka_Guest · Подключение по QR',
    defaultValue: 'WIFI:T:WPA;S:Kromka_Guest;P:coffee2026;;',
    placeholder: 'WIFI:T:WPA;S:ИмяСети;P:Пароль;;',
  },
  tips: {
    id: 'tips',
    label: 'Чаевые бариста',
    title: 'Чаевые команде',
    subtitle: 'Поблагодарить бариста за вкусный кофе',
    defaultValue: 'https://kromka.coffee/tips',
    placeholder: 'Ссылка на сервис чаевых',
  },
};
