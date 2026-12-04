import {
  AnimalEntity,
  AnimalId,
  CarryItemId,
  SHOP_BUILDING,
  VehicleId,
  VehiclePositions,
  WorldQuestId,
  ZoneId,
} from '../types/game';

export const INTERIOR_W = 640;
export const INTERIOR_H = 440;

export interface BuildingDef {
  id: Exclude<ZoneId, 'outside'>;
  nameEn: string;
  nameId: string;
  signText: string;
  x: number;
  y: number;
  w: number;
  h: number;
  doorX: number;
  doorY: number;
  spawnOutsideX: number;
  spawnOutsideY: number;
  roofColor: string;
  trimColor: string;
  wallColor: string;
}

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'market',
    nameEn: 'Town Market',
    nameId: 'Toko Kota',
    signText: 'TOWN MARKET',
    x: SHOP_BUILDING.x,
    y: SHOP_BUILDING.y,
    w: SHOP_BUILDING.w,
    h: SHOP_BUILDING.h,
    doorX: SHOP_BUILDING.doorX,
    doorY: SHOP_BUILDING.doorY,
    spawnOutsideX: SHOP_BUILDING.doorX,
    spawnOutsideY: SHOP_BUILDING.doorY + 26,
    roofColor: '#2563EB',
    trimColor: '#F59E0B',
    wallColor: '#F8FAFC',
  },
  {
    id: 'house',
    nameEn: "Kenzo's House",
    nameId: 'Rumah Kenzo',
    signText: "KENZO'S HOUSE",
    x: 115,
    y: 650,
    w: 175,
    h: 118,
    doorX: 202,
    doorY: 782,
    spawnOutsideX: 202,
    spawnOutsideY: 806,
    roofColor: '#DC2626',
    trimColor: '#FACC15',
    wallColor: '#FEF3C7',
  },
  {
    id: 'school',
    nameEn: 'Smart School',
    nameId: 'Sekolah Pintar',
    signText: 'SMART SCHOOL',
    x: 575,
    y: 125,
    w: 205,
    h: 122,
    doorX: 678,
    doorY: 262,
    spawnOutsideX: 678,
    spawnOutsideY: 288,
    roofColor: '#0284C7',
    trimColor: '#34D399',
    wallColor: '#EFF6FF',
  },
];

export function getBuildingById(id: Exclude<ZoneId, 'outside'>): BuildingDef {
  return BUILDINGS.find((b) => b.id === id) ?? BUILDINGS[0];
}

export const WEST_PIER = { x: 878, y: 742, w: 58, h: 48 };
export const EAST_PIER = { x: 1044, y: 742, w: 58, h: 48 };

export interface InteriorFurniture {
  id: string;
  kind:
    | 'bed'
    | 'desk'
    | 'chair'
    | 'bookshelf'
    | 'toolbox'
    | 'table'
    | 'blackboard'
    | 'globe'
    | 'clock'
    | 'fruit_stand'
    | 'register'
    | 'medicine_counter'
    | 'snack_shelf';
  nameEn: string;
  nameId: string;
  sentenceEn: string;
  sentenceId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  solid: boolean;
}

export interface InteriorNpcDef {
  id: 'teacher' | 'shopkeeper';
  name: string;
  roleEn: string;
  x: number;
  y: number;
  shirtColor: string;
  skinColor: string;
  hatColor: string;
}

export interface InteriorRoomDef {
  id: Exclude<ZoneId, 'outside'>;
  titleEn: string;
  titleId: string;
  floorPrimary: string;
  floorSecondary: string;
  wallColor: string;
  exitX: number;
  exitY: number;
  spawnX: number;
  spawnY: number;
  furniture: InteriorFurniture[];
  npc?: InteriorNpcDef;
}

export const INTERIOR_ROOMS: Record<Exclude<ZoneId, 'outside'>, InteriorRoomDef> = {
  house: {
    id: 'house',
    titleEn: "Kenzo's House",
    titleId: 'Rumah Kenzo',
    floorPrimary: '#D9A066',
    floorSecondary: '#C88D55',
    wallColor: '#7C2D12',
    exitX: 320,
    exitY: 404,
    spawnX: 320,
    spawnY: 350,
    furniture: [
      {
        id: 'house_bed',
        kind: 'bed',
        nameEn: 'Bed',
        nameId: 'Kasur',
        sentenceEn: 'This is a cozy bed. I sleep on my bed at night.',
        sentenceId: 'Ini adalah kasur yang nyaman. Aku tidur di kasurku pada malam hari.',
        x: 64,
        y: 96,
        w: 112,
        h: 72,
        solid: true,
      },
      {
        id: 'house_bookshelf',
        kind: 'bookshelf',
        nameEn: 'Bookshelf',
        nameId: 'Rak Buku',
        sentenceEn: 'The bookshelf is full of English story books.',
        sentenceId: 'Rak buku ini penuh dengan buku cerita Bahasa Inggris.',
        x: 245,
        y: 78,
        w: 120,
        h: 48,
        solid: true,
      },
      {
        id: 'house_desk',
        kind: 'desk',
        nameEn: 'Study Desk',
        nameId: 'Meja Belajar',
        sentenceEn: 'Kenzo reads and writes English at the study desk.',
        sentenceId: 'Kenzo membaca dan menulis Bahasa Inggris di meja belajar.',
        x: 450,
        y: 92,
        w: 118,
        h: 56,
        solid: true,
      },
      {
        id: 'house_chair',
        kind: 'chair',
        nameEn: 'Wooden Chair',
        nameId: 'Kursi Kayu',
        sentenceEn: 'Please sit down on the wooden chair.',
        sentenceId: 'Silakan duduk di kursi kayu.',
        x: 492,
        y: 162,
        w: 36,
        h: 34,
        solid: true,
      },
      {
        id: 'house_table',
        kind: 'table',
        nameEn: 'Kitchen Table',
        nameId: 'Meja Dapur',
        sentenceEn: 'We eat healthy breakfast at the kitchen table.',
        sentenceId: 'Kami makan sarapan sehat di meja dapur.',
        x: 84,
        y: 256,
        w: 108,
        h: 64,
        solid: true,
      },
      {
        id: 'house_toolbox',
        kind: 'toolbox',
        nameEn: 'Toolbox',
        nameId: 'Kotak Perkakas',
        sentenceEn: 'The red toolbox holds a wrench to fix things.',
        sentenceId: 'Kotak perkakas merah menyimpan kunci inggris untuk memperbaiki barang.',
        x: 478,
        y: 274,
        w: 84,
        h: 48,
        solid: true,
      },
    ],
  },
  school: {
    id: 'school',
    titleEn: 'Smart School',
    titleId: 'Sekolah Pintar',
    floorPrimary: '#E2E8F0',
    floorSecondary: '#CBD5E1',
    wallColor: '#1E3A8A',
    exitX: 320,
    exitY: 404,
    spawnX: 320,
    spawnY: 350,
    npc: {
      id: 'teacher',
      name: 'Ms. Clara',
      roleEn: 'English Teacher',
      x: 320,
      y: 156,
      shirtColor: '#7C3AED',
      skinColor: '#FDBA74',
      hatColor: '#4C1D95',
    },
    furniture: [
      {
        id: 'school_blackboard',
        kind: 'blackboard',
        nameEn: 'Blackboard',
        nameId: 'Papan Tulis',
        sentenceEn: 'The teacher writes new English words on the blackboard.',
        sentenceId: 'Guru menulis kata Bahasa Inggris baru di papan tulis.',
        x: 200,
        y: 62,
        w: 240,
        h: 34,
        solid: true,
      },
      {
        id: 'school_teacher_desk',
        kind: 'desk',
        nameEn: "Teacher's Desk",
        nameId: 'Meja Guru',
        sentenceEn: "This is the teacher's desk at the front of the classroom.",
        sentenceId: 'Ini adalah meja guru di bagian depan kelas.',
        x: 266,
        y: 186,
        w: 108,
        h: 44,
        solid: true,
      },
      {
        id: 'school_bookshelf',
        kind: 'bookshelf',
        nameEn: 'Library Shelf',
        nameId: 'Rak Perpustakaan',
        sentenceEn: 'Borrow a blue book from the library shelf!',
        sentenceId: 'Pinjam buku biru dari rak perpustakaan!',
        x: 58,
        y: 88,
        w: 104,
        h: 48,
        solid: true,
      },
      {
        id: 'school_globe',
        kind: 'globe',
        nameEn: 'World Globe',
        nameId: 'Bola Dunia',
        sentenceEn: 'English is spoken all around the world!',
        sentenceId: 'Bahasa Inggris digunakan di seluruh dunia!',
        x: 500,
        y: 96,
        w: 48,
        h: 48,
        solid: true,
      },
      {
        id: 'school_student_desk_l',
        kind: 'table',
        nameEn: 'Student Desk',
        nameId: 'Meja Siswa',
        sentenceEn: 'Students study together at the student desk.',
        sentenceId: 'Para siswa belajar bersama di meja siswa.',
        x: 92,
        y: 264,
        w: 112,
        h: 50,
        solid: true,
      },
      {
        id: 'school_student_desk_r',
        kind: 'table',
        nameEn: 'Study Table',
        nameId: 'Meja Kelompok',
        sentenceEn: 'We practice speaking English at the study table.',
        sentenceId: 'Kami berlatih berbicara Bahasa Inggris di meja kelompok.',
        x: 436,
        y: 264,
        w: 112,
        h: 50,
        solid: true,
      },
    ],
  },
  market: {
    id: 'market',
    titleEn: 'Town Market',
    titleId: 'Toko Kota',
    floorPrimary: '#FDE68A',
    floorSecondary: '#FCD34D',
    wallColor: '#92400E',
    exitX: 320,
    exitY: 404,
    spawnX: 320,
    spawnY: 350,
    npc: {
      id: 'shopkeeper',
      name: 'Shopkeeper Luna',
      roleEn: 'Market Owner',
      x: 158,
      y: 162,
      shirtColor: '#EA580C',
      skinColor: '#FED7AA',
      hatColor: '#F59E0B',
    },
    furniture: [
      {
        id: 'market_register',
        kind: 'register',
        nameEn: 'Cash Register',
        nameId: 'Mesin Kasir',
        sentenceEn: 'Pay with LexBux coins at the cash register!',
        sentenceId: 'Bayar dengan koin LexBux di mesin kasir!',
        x: 94,
        y: 192,
        w: 126,
        h: 46,
        solid: true,
      },
      {
        id: 'market_fruits',
        kind: 'fruit_stand',
        nameEn: 'Fruit Stand',
        nameId: 'Rak Buah Segar',
        sentenceEn: 'Fresh red apples are on the fruit stand!',
        sentenceId: 'Apel merah segar ada di rak buah!',
        x: 278,
        y: 96,
        w: 126,
        h: 62,
        solid: true,
      },
      {
        id: 'market_medicine',
        kind: 'medicine_counter',
        nameEn: 'Medicine Counter',
        nameId: 'Meja Obat',
        sentenceEn: 'Medicine helps us stay healthy and strong.',
        sentenceId: 'Obat membantu kita tetap sehat dan kuat.',
        x: 454,
        y: 96,
        w: 124,
        h: 62,
        solid: true,
      },
      {
        id: 'market_snacks',
        kind: 'snack_shelf',
        nameEn: 'Snack Shelf',
        nameId: 'Rak Camilan',
        sentenceEn: 'Choose healthy snacks from the snack shelf.',
        sentenceId: 'Pilih camilan sehat dari rak camilan.',
        x: 454,
        y: 256,
        w: 122,
        h: 58,
        solid: true,
      },
      {
        id: 'market_table',
        kind: 'table',
        nameEn: 'Display Table',
        nameId: 'Meja Pajangan',
        sentenceEn: 'Look at the cool gear on the display table!',
        sentenceId: 'Lihat perlengkapan keren di meja pajangan!',
        x: 84,
        y: 282,
        w: 110,
        h: 52,
        solid: true,
      },
    ],
  },
};

export interface CarryItemMeta {
  id: CarryItemId;
  nameEn: string;
  nameId: string;
  color: string;
  sentenceEn: string;
  sentenceId: string;
}

export const CARRY_ITEMS: Record<CarryItemId, CarryItemMeta> = {
  apple: {
    id: 'apple',
    nameEn: 'Apple',
    nameId: 'Apel',
    color: '#EF4444',
    sentenceEn: 'A fresh red apple! Teachers and horses love apples.',
    sentenceId: 'Apel merah segar! Guru dan kuda sangat suka apel.',
  },
  golden_key: {
    id: 'golden_key',
    nameEn: 'Golden Key',
    nameId: 'Kunci Emas',
    color: '#FACC15',
    sentenceEn: 'A shiny golden key! It unlocks special mysteries.',
    sentenceId: 'Kunci emas berkilau! Dapat membuka rahasia spesial.',
  },
  wrench: {
    id: 'wrench',
    nameEn: 'Wrench',
    nameId: 'Kunci Inggris',
    color: '#94A3B8',
    sentenceEn: 'A steel wrench! Officer Bob needs this tool for repairs.',
    sentenceId: 'Kunci inggris baja! Officer Bob butuh alat ini untuk perbaikan.',
  },
  blue_book: {
    id: 'blue_book',
    nameEn: 'Blue Book',
    nameId: 'Buku Biru',
    color: '#3B82F6',
    sentenceEn: 'A blue English dictionary book from Smart School.',
    sentenceId: 'Buku kamus Bahasa Inggris berwarna biru dari Smart School.',
  },
  watering_can: {
    id: 'watering_can',
    nameEn: 'Watering Can',
    nameId: 'Penyiram Tanaman',
    color: '#10B981',
    sentenceEn: 'A green watering can to water flowers and trees.',
    sentenceId: 'Penyiram tanaman hijau untuk menyiram bunga dan pohon.',
  },
  medicine: {
    id: 'medicine',
    nameEn: 'Medicine',
    nameId: 'Obat',
    color: '#EC4899',
    sentenceEn: 'A bottle of medicine to help sick friends recover.',
    sentenceId: 'Sebotol obat untuk membantu teman yang sakit pulih.',
  },
};

export interface WorldItemSpawn {
  id: string;
  itemId: CarryItemId;
  zone: ZoneId;
  x: number;
  y: number;
}

export const WORLD_ITEM_SPAWNS: WorldItemSpawn[] = [
  { id: 'spawn_wrench_house', itemId: 'wrench', zone: 'house', x: 452, y: 312 },
  { id: 'spawn_key_house', itemId: 'golden_key', zone: 'house', x: 142, y: 244 },
  { id: 'spawn_book_school', itemId: 'blue_book', zone: 'school', x: 112, y: 158 },
  { id: 'spawn_apple_market', itemId: 'apple', zone: 'market', x: 340, y: 176 },
  { id: 'spawn_medicine_market', itemId: 'medicine', zone: 'market', x: 516, y: 176 },
  { id: 'spawn_watering_outside', itemId: 'watering_can', zone: 'outside', x: 325, y: 842 },
  { id: 'spawn_apple_outside', itemId: 'apple', zone: 'outside', x: 785, y: 855 },
];

export interface VehicleMeta {
  id: VehicleId;
  nameEn: string;
  nameId: string;
  speedBonusPct: number;
  waterOnly: boolean;
  sentenceEn: string;
  sentenceId: string;
}

export const VEHICLES: Record<VehicleId, VehicleMeta> = {
  bicycle: {
    id: 'bicycle',
    nameEn: 'Bicycle',
    nameId: 'Sepeda',
    speedBonusPct: 65,
    waterOnly: false,
    sentenceEn: 'Kenzo is riding the Bicycle! Pedaling is fast and healthy.',
    sentenceId: 'Kenzo mengendarai Sepeda! Mengayuh sepeda itu cepat dan sehat.',
  },
  boat: {
    id: 'boat',
    nameEn: 'Wooden Boat',
    nameId: 'Perahu Kayu',
    speedBonusPct: 55,
    waterOnly: true,
    sentenceEn: 'Kenzo is sailing the Wooden Boat across the river!',
    sentenceId: 'Kenzo mendayung Perahu Kayu menyeberangi sungai!',
  },
  scooter: {
    id: 'scooter',
    nameEn: 'Scooter',
    nameId: 'Skuter',
    speedBonusPct: 80,
    waterOnly: false,
    sentenceEn: 'Zoom! Kenzo is riding the Scooter around Town!',
    sentenceId: 'Wush! Kenzo melaju naik Skuter keliling kota!',
  },
};

export function defaultVehiclePositions(): VehiclePositions {
  return {
    bicycle: { x: 306, y: 782 },
    boat: { x: 960, y: 766 },
    scooter: { x: 472, y: 468 },
  };
}

export interface AnimalMeta {
  id: AnimalId;
  nameEn: string;
  nameId: string;
  soundEn: string;
  sentenceEn: string;
  sentenceId: string;
  color: string;
}

export const ANIMALS_META: Record<AnimalId, AnimalMeta> = {
  chicken: {
    id: 'chicken',
    nameEn: 'Chicken',
    nameId: 'Ayam',
    soundEn: 'Cluck, cluck!',
    sentenceEn: 'This is a Chicken! The chicken says cluck, cluck!',
    sentenceId: 'Ini adalah Ayam! Ayam berbunyi petok, petok!',
    color: '#F59E0B',
  },
  cat: {
    id: 'cat',
    nameEn: 'Cat',
    nameId: 'Kucing',
    soundEn: 'Meow!',
    sentenceEn: 'This is a cute Cat! The cat says meow!',
    sentenceId: 'Ini adalah Kucing lucu! Kucing berbunyi meong!',
    color: '#FB923C',
  },
  duck: {
    id: 'duck',
    nameEn: 'Duck',
    nameId: 'Bebek',
    soundEn: 'Quack, quack!',
    sentenceEn: 'This is a Duck near the water! The duck says quack, quack!',
    sentenceId: 'Ini adalah Bebek di dekat air! Bebek berbunyi kwek, kwek!',
    color: '#FACC15',
  },
  horse: {
    id: 'horse',
    nameEn: 'Horse',
    nameId: 'Kuda',
    soundEn: 'Neigh!',
    sentenceEn: 'This is a strong Horse! The horse says neigh and loves red apples!',
    sentenceId: 'Ini adalah Kuda yang kuat! Kuda meringkik dan suka apel merah!',
    color: '#92400E',
  },
};

export function createInitialAnimals(): AnimalEntity[] {
  return [
    {
      id: 'chicken',
      nameEn: 'Chicken',
      nameId: 'Ayam',
      soundEn: 'Cluck, cluck!',
      x: 270,
      y: 660,
      homeX: 270,
      homeY: 660,
      roamRadiusX: 75,
      roamRadiusY: 55,
      tx: 300,
      ty: 685,
      facing: 'right',
      walkPhase: 0,
      wait: 0.4,
      isMoving: false,
    },
    {
      id: 'cat',
      nameEn: 'Cat',
      nameId: 'Kucing',
      soundEn: 'Meow!',
      x: 170,
      y: 855,
      homeX: 170,
      homeY: 855,
      roamRadiusX: 85,
      roamRadiusY: 50,
      tx: 220,
      ty: 860,
      facing: 'down',
      walkPhase: 0,
      wait: 0.9,
      isMoving: false,
    },
    {
      id: 'duck',
      nameEn: 'Duck',
      nameId: 'Bebek',
      soundEn: 'Quack, quack!',
      x: 882,
      y: 695,
      homeX: 882,
      homeY: 695,
      roamRadiusX: 35,
      roamRadiusY: 75,
      tx: 878,
      ty: 650,
      facing: 'up',
      walkPhase: 0,
      wait: 0.6,
      isMoving: false,
    },
    {
      id: 'horse',
      nameEn: 'Horse',
      nameId: 'Kuda',
      soundEn: 'Neigh!',
      x: 1205,
      y: 410,
      homeX: 1205,
      homeY: 410,
      roamRadiusX: 105,
      roamRadiusY: 100,
      tx: 1165,
      ty: 455,
      facing: 'left',
      walkPhase: 0,
      wait: 0.5,
      isMoving: false,
    },
  ];
}

export interface WorldQuestDef {
  id: WorldQuestId;
  titleEn: string;
  descEn: string;
  descId: string;
  rewardCoins: number;
  category: 'Item' | 'Vehicle' | 'Animal';
}

export const WORLD_QUESTS: WorldQuestDef[] = [
  {
    id: 'wrench_to_bob',
    titleEn: 'Bring a Wrench to Officer Bob',
    descEn: "Take the Wrench inside Kenzo's House and bring it to Officer Bob.",
    descId: 'Ambil Wrench di dalam Kenzo’s House lalu bawa ke Officer Bob.',
    rewardCoins: 25,
    category: 'Item',
  },
  {
    id: 'apple_to_teacher',
    titleEn: 'Give an Apple to the Teacher',
    descEn: 'Take an Apple from Town Market and give it to Ms. Clara at Smart School.',
    descId: 'Ambil Apple di Town Market lalu berikan ke Ms. Clara di Smart School.',
    rewardCoins: 25,
    category: 'Item',
  },
  {
    id: 'bike_to_school',
    titleEn: 'Ride the Bicycle to Smart School',
    descEn: "Ride the Bicycle near Kenzo's House all the way to Smart School!",
    descId: 'Naik Bicycle di dekat rumah dan kendarai sampai ke depan Smart School!',
    rewardCoins: 25,
    category: 'Vehicle',
  },
  {
    id: 'boat_to_east_island',
    titleEn: 'Take the Boat to East Island',
    descEn: 'Board the Wooden Boat at the river pier and cross to East Island.',
    descId: 'Naik Wooden Boat di dermaga sungai lalu seberangi ke East Island.',
    rewardCoins: 30,
    category: 'Vehicle',
  },
  {
    id: 'feed_horse_apple',
    titleEn: 'Feed an Apple to the Horse',
    descEn: 'Hold an Apple and greet the Horse on East Island to feed it!',
    descId: 'Pegang Apple lalu dekati Horse di East Island untuk memberinya makan!',
    rewardCoins: 30,
    category: 'Animal',
  },
  {
    id: 'book_to_market',
    titleEn: 'Deliver Blue Book to Town Market',
    descEn: 'Take the Blue Book inside Smart School and bring it to Shopkeeper Luna.',
    descId: 'Ambil Blue Book di Smart School lalu antarkan ke Shopkeeper Luna di Town Market.',
    rewardCoins: 25,
    category: 'Item',
  },
];
