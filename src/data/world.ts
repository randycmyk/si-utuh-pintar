import {
  AnimalEntity,
  AnimalId,
  CarryItemId,
  FamilyMemberId,
  SHOP_BUILDING,
  VehicleId,
  VehiclePositions,
  WorldQuestId,
  WorldRegionId,
  ZoneId,
} from '../types/game';

export const INTERIOR_W = 640;
export const INTERIOR_H = 440;
export const HOUSE_INTERIOR_W = 1360;
export const HOUSE_INTERIOR_H = 960;

export function getInteriorDimensions(zone: ZoneId): { w: number; h: number } {
  if (zone === 'house') {
    return { w: HOUSE_INTERIOR_W, h: HOUSE_INTERIOR_H };
  }
  return { w: INTERIOR_W, h: INTERIOR_H };
}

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
    nameEn: "My House",
    nameId: 'Rumah Pemain',
    signText: 'MY HOUSE',
    x: 615,
    y: 2220,
    w: 180,
    h: 120,
    doorX: 705,
    doorY: 2356,
    spawnOutsideX: 705,
    spawnOutsideY: 2394,
    roofColor: '#DC2626',
    trimColor: '#FACC15',
    wallColor: '#FEF3C7',
  },
  {
    id: 'school',
    nameEn: 'Smart School',
    nameId: 'Sekolah Pintar',
    signText: 'SMART SCHOOL',
    x: 1310,
    y: 650,
    w: 210,
    h: 125,
    doorX: 1415,
    doorY: 792,
    spawnOutsideX: 1415,
    spawnOutsideY: 828,
    roofColor: '#0284C7',
    trimColor: '#34D399',
    wallColor: '#EFF6FF',
  },
];

export function getBuildingById(id: Exclude<ZoneId, 'outside'>): BuildingDef {
  return BUILDINGS.find((b) => b.id === id) ?? BUILDINGS[0];
}

export const WEST_PIER = { x: 2068, y: 1775, w: 66, h: 56 };
export const EAST_PIER = { x: 2306, y: 1775, w: 66, h: 56 };

export interface InteriorFurniture {
  id: string;
  kind:
    | 'bed'
    | 'master_bed'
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
    | 'snack_shelf'
    | 'sofa'
    | 'coffee_table'
    | 'floor_lamp'
    | 'tv'
    | 'wardrobe'
    | 'creative_desk'
    | 'design_laptop'
    | 'studio_shelf'
    | 'nightstand'
    | 'welcome_mat'
    | 'flower_pot'
    | 'family_car'
    | 'motorcycle'
    | 'swivel_chair'
    | 'wall_map'
    | 'display_shelf'
    | 'trophy_cabinet'
    | 'grand_sofa'
    | 'grand_desk';
  nameEn: string;
  nameId: string;
  sentenceEn: string;
  sentenceId: string;
  roomLabel?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  solid: boolean;
}

export interface InteriorPartitionWall {
  x: number;
  y: number;
  w: number;
  h: number;
  wallColor?: string;
  capColor?: string;
}

export interface InteriorZoneSurface {
  labelEn: string;
  labelId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  accentColor?: string;
  kind: 'rug' | 'porch' | 'garage' | 'studio';
}

export interface FamilyNpcDef {
  id: FamilyMemberId;
  name: string;
  roleEn: string;
  x: number;
  y: number;
  facingYaw: number;
  activity: 'typing_computer' | 'scrolling_phone';
}

export interface SecondaryExitDef {
  x: number;
  y: number;
  label: string;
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
  width: number;
  height: number;
  titleEn: string;
  titleId: string;
  floorPrimary: string;
  floorSecondary: string;
  wallColor: string;
  exitX: number;
  exitY: number;
  secondaryExits?: SecondaryExitDef[];
  spawnX: number;
  spawnY: number;
  partitionWalls?: InteriorPartitionWall[];
  zoneSurfaces?: InteriorZoneSurface[];
  familyMembers?: FamilyNpcDef[];
  furniture: InteriorFurniture[];
  npc?: InteriorNpcDef;
  /** Optional inner room bounds within the room coordinate space (for dynamic house sizes Lv.1..4) */
  bounds?: { minX: number; maxX: number; minY: number; maxY: number };
  /** Optional dynamic house styling metadata */
  houseLevel?: 1 | 2 | 3 | 4;
  ownerDisplayName?: string;
  accentColor?: string;
  floorStyle?: 'wood_cabin' | 'modern_wood' | 'cyber_tile' | 'golden_marble';
  wallPlaqueText?: string;
}

export const INTERIOR_ROOMS: Record<Exclude<ZoneId, 'outside'>, InteriorRoomDef> = {
  house: {
    id: 'house',
    width: HOUSE_INTERIOR_W,
    height: HOUSE_INTERIOR_H,
    titleEn: "Player's House",
    titleId: 'Rumah Pemain',
    floorPrimary: '#DFB07D',
    floorSecondary: '#CF9C67',
    wallColor: '#7C2D12',
    exitX: 790,
    exitY: 912,
    secondaryExits: [
      { x: 1135, y: 906, label: 'Exit via Garage Door' },
    ],
    spawnX: 790,
    spawnY: 852,
    zoneSurfaces: [
      {
        labelEn: "PLAYER'S BEDROOM",
        labelId: 'Kamar Tidur',
        x: 64,
        y: 80,
        w: 382,
        h: 282,
        color: '#93C5FD',
        accentColor: '#3B82F6',
        kind: 'rug',
      },
      {
        labelEn: "DAD'S CREATIVE STUDIO",
        labelId: 'Ruang Kerja Kreatif Papa',
        x: 486,
        y: 80,
        w: 440,
        h: 282,
        color: '#334155',
        accentColor: '#38BDF8',
        kind: 'studio',
      },
      {
        labelEn: 'MASTER BEDROOM',
        labelId: 'Kamar Utama',
        x: 64,
        y: 508,
        w: 326,
        h: 266,
        color: '#F59E0B',
        accentColor: '#B45309',
        kind: 'rug',
      },
      {
        labelEn: 'LIVING ROOM',
        labelId: 'Ruang Tamu',
        x: 465,
        y: 432,
        w: 282,
        h: 294,
        color: '#0284C7',
        accentColor: '#E0F2FE',
        kind: 'rug',
      },
      {
        labelEn: 'FRONT PORCH',
        labelId: 'Teras Depan',
        x: 416,
        y: 800,
        w: 522,
        h: 148,
        color: '#A16207',
        accentColor: '#78350F',
        kind: 'porch',
      },
      {
        labelEn: 'HOME GARAGE',
        labelId: 'Garasi Rumah',
        x: 952,
        y: 44,
        w: 374,
        h: 886,
        color: '#94A3B8',
        accentColor: '#FACC15',
        kind: 'garage',
      },
    ],
    partitionWalls: [
      // Vertical divider between Player's Bedroom & Dad's Creative Studio (X = 465)
      { x: 458, y: 40, w: 16, h: 344, wallColor: '#E7CFA8', capColor: '#92400E' },
      // South wall of Player's Bedroom (Y = 380) with wide 130-unit doorway at X = 270..400
      { x: 36, y: 374, w: 234, h: 16, wallColor: '#E7CFA8', capColor: '#92400E' },
      { x: 400, y: 374, w: 74, h: 16, wallColor: '#E7CFA8', capColor: '#92400E' },
      // South wall of Dad's Creative Studio (Y = 380) with wide 140-unit doorway at X = 640..780
      { x: 465, y: 374, w: 175, h: 16, wallColor: '#CBD5E1', capColor: '#0284C7' },
      { x: 780, y: 374, w: 172, h: 16, wallColor: '#CBD5E1', capColor: '#0284C7' },
      // North wall of Master Bedroom (Y = 490)
      { x: 36, y: 484, w: 382, h: 16, wallColor: '#E7CFA8', capColor: '#92400E' },
      // East wall of Master Bedroom (X = 410) with wide 130-unit doorway at Y = 570..700
      { x: 404, y: 484, w: 16, h: 86, wallColor: '#E7CFA8', capColor: '#92400E' },
      { x: 404, y: 700, w: 16, h: 104, wallColor: '#E7CFA8', capColor: '#92400E' },
      // South wall dividing Master Bedroom & Living Room from Front Porch (Y = 795) with wide 140-unit Front Entrance at X = 720..860
      { x: 36, y: 790, w: 684, h: 16, wallColor: '#E7CFA8', capColor: '#78350F' },
      { x: 860, y: 790, w: 92, h: 16, wallColor: '#E7CFA8', capColor: '#78350F' },
      // West porch wooden railing separating yard/Master Bedroom south side from Front Porch
      { x: 406, y: 800, w: 14, h: 132, wallColor: '#B45309', capColor: '#78350F' },
      // Main House <-> Connected Home Garage wall (X = 945) with wide 140-unit interior garage doorway at Y = 530..670
      { x: 938, y: 40, w: 18, h: 490, wallColor: '#CBD5E1', capColor: '#475569' },
      { x: 938, y: 670, w: 18, h: 266, wallColor: '#CBD5E1', capColor: '#475569' },
    ],
    familyMembers: [
      {
        id: 'dad',
        name: 'Papa (Dad)',
        roleEn: 'Creative Designer',
        x: 632,
        y: 204,
        facingYaw: Math.PI, // Facing North toward the wide creative computer monitor
        activity: 'typing_computer',
      },
      {
        id: 'mom',
        name: 'Mama (Mom)',
        roleEn: 'Warm Homemaker',
        x: 588,
        y: 492,
        facingYaw: 0, // Facing South toward the coffee table & entrance
        activity: 'scrolling_phone',
      },
    ],
    furniture: [
      // ==================== FRONT PORCH (TERAS DEPAN) ====================
      {
        id: 'house_welcome_mat',
        kind: 'welcome_mat',
        nameEn: 'Welcome Mat',
        nameId: 'Keset Selamat Datang',
        sentenceEn: 'The Welcome Mat greets every guest at our front porch!',
        sentenceId: 'Keset Selamat Datang menyambut setiap tamu di teras depan rumah kita!',
        roomLabel: 'Front Porch',
        x: 742,
        y: 814,
        w: 96,
        h: 44,
        solid: false,
      },
      {
        id: 'house_flower_pot',
        kind: 'flower_pot',
        nameEn: 'Flower Pot',
        nameId: 'Pot Bunga Teras',
        sentenceEn: 'Colorful flowers grow happily inside the wooden porch flower pot.',
        sentenceId: 'Bunga warna-warni tumbuh subur di dalam pot bunga teras kayu.',
        roomLabel: 'Front Porch',
        x: 530,
        y: 832,
        w: 56,
        h: 56,
        solid: true,
      },
      {
        id: 'house_flower_pot_right',
        kind: 'flower_pot',
        nameEn: 'Porch Planter',
        nameId: 'Tanaman Pot Teras',
        sentenceEn: 'Watering the porch planter keeps our front terrace fresh and green!',
        sentenceId: 'Menyiram tanaman pot teras menjaga teras depan tetap segar dan hijau!',
        roomLabel: 'Front Porch',
        x: 866,
        y: 832,
        w: 56,
        h: 56,
        solid: true,
      },

      // ==================== LIVING ROOM (RUANG TAMU) ====================
      {
        id: 'house_sofa',
        kind: 'sofa',
        nameEn: 'Comfy Sofa',
        nameId: 'Sofa Empuk',
        sentenceEn: 'Our family sits together on the comfy sofa in the living room.',
        sentenceId: 'Keluarga kami duduk bersama di sofa empuk di ruang tamu.',
        roomLabel: 'Living Room',
        x: 494,
        y: 454,
        w: 186,
        h: 66,
        solid: true,
      },
      {
        id: 'house_coffee_table',
        kind: 'coffee_table',
        nameEn: 'Coffee Table',
        nameId: 'Meja Tamu',
        sentenceEn: 'Warm tea and fresh fruit sit neatly on the coffee table.',
        sentenceId: 'Teh hangat dan buah segar tersaji rapi di atas meja tamu.',
        roomLabel: 'Living Room',
        x: 536,
        y: 560,
        w: 104,
        h: 48,
        solid: true,
      },
      {
        id: 'house_floor_lamp',
        kind: 'floor_lamp',
        nameEn: 'Floor Lamp',
        nameId: 'Lampu Berdiri',
        sentenceEn: 'The standing floor lamp gives a warm, cozy light in the evening.',
        sentenceId: 'Lampu berdiri memberikan cahaya hangat yang nyaman pada sore hari.',
        roomLabel: 'Living Room',
        x: 694,
        y: 458,
        w: 44,
        h: 44,
        solid: true,
      },
      {
        id: 'house_tv',
        kind: 'tv',
        nameEn: 'Television',
        nameId: 'Televisi',
        sentenceEn: 'We watch fun English cartoons together on the television.',
        sentenceId: 'Kami menonton kartun Bahasa Inggris yang seru bersama di televisi.',
        roomLabel: 'Living Room',
        x: 504,
        y: 656,
        w: 156,
        h: 46,
        solid: true,
      },

      // ==================== ROOM 1: PLAYER'S BEDROOM (KAMAR TIDUR KARAKTER) ====================
      {
        id: 'house_bed',
        kind: 'bed',
        nameEn: 'Bed',
        nameId: 'Tempat Tidur',
        sentenceEn: 'This is my cozy bed. I get plenty of rest at night!',
        sentenceId: 'Ini adalah tempat tidurku yang nyaman. Aku beristirahat cukup di malam hari!',
        roomLabel: "Player's Bedroom",
        x: 72,
        y: 92,
        w: 120,
        h: 82,
        solid: true,
      },
      {
        id: 'house_bookshelf',
        kind: 'bookshelf',
        nameEn: 'Bookshelf',
        nameId: 'Rak Buku',
        sentenceEn: 'The bookshelf is full of exciting English story books.',
        sentenceId: 'Rak buku ini penuh dengan buku cerita Bahasa Inggris yang seru.',
        roomLabel: "Player's Bedroom",
        x: 244,
        y: 72,
        w: 132,
        h: 46,
        solid: true,
      },
      {
        id: 'house_desk',
        kind: 'desk',
        nameEn: 'Study Desk',
        nameId: 'Meja Belajar',
        sentenceEn: 'Kenzo reads and practices English vocabulary at the study desk.',
        sentenceId: 'Kenzo membaca dan berlatih kosakata Bahasa Inggris di meja belajar.',
        roomLabel: "Player's Bedroom",
        x: 72,
        y: 268,
        w: 118,
        h: 58,
        solid: true,
      },
      {
        id: 'house_wardrobe',
        kind: 'wardrobe',
        nameEn: 'Wardrobe',
        nameId: 'Lemari Pakaian',
        sentenceEn: 'I keep my favorite shirts, pants, and sneakers inside the wardrobe.',
        sentenceId: 'Aku menyimpan baju, celana, dan sepatu favoritku di dalam lemari pakaian.',
        roomLabel: "Player's Bedroom",
        x: 374,
        y: 162,
        w: 62,
        h: 110,
        solid: true,
      },

      // ==================== ROOM 2: DAD'S CREATIVE STUDIO (RUANG KERJA KREATIF PAPA) ====================
      {
        id: 'house_creative_desk',
        kind: 'creative_desk',
        nameEn: 'Computer Screen',
        nameId: 'Layar Komputer Kreatif',
        sentenceEn: 'Dad designs awesome 3D projects on his bright computer screen!',
        sentenceId: 'Papa mendesain proyek 3D keren di layar komputer yang terang!',
        roomLabel: "Dad's Creative Studio",
        x: 528,
        y: 94,
        w: 208,
        h: 66,
        solid: true,
      },
      {
        id: 'house_design_laptop',
        kind: 'design_laptop',
        nameEn: 'Design Laptop',
        nameId: 'Laptop Desain',
        sentenceEn: 'The design laptop helps Dad draw digital art and write ideas.',
        sentenceId: 'Laptop desain membantu Papa menggambar karya digital dan menulis ide.',
        roomLabel: "Dad's Creative Studio",
        x: 794,
        y: 102,
        w: 112,
        h: 58,
        solid: true,
      },
      {
        id: 'house_studio_shelf',
        kind: 'studio_shelf',
        nameEn: 'Creative Shelf',
        nameId: 'Rak Karya Kreatif',
        sentenceEn: 'Color palettes, blueprints, and robot models sit on the creative shelf.',
        sentenceId: 'Palet warna, sketsa desain, dan model robot tersusun di rak karya kreatif.',
        roomLabel: "Dad's Creative Studio",
        x: 490,
        y: 230,
        w: 56,
        h: 112,
        solid: true,
      },

      // ==================== ROOM 3: MASTER BEDROOM (KAMAR UTAMA) ====================
      {
        id: 'house_master_bed',
        kind: 'master_bed',
        nameEn: 'Master Bed',
        nameId: 'Tempat Tidur Utama',
        sentenceEn: 'The big master bed has two soft pillows and a warm golden quilt.',
        sentenceId: 'Tempat tidur utama yang besar memiliki dua bantal empuk dan selimut hangat.',
        roomLabel: 'Master Bedroom',
        x: 72,
        y: 522,
        w: 152,
        h: 118,
        solid: true,
      },
      {
        id: 'house_nightstand',
        kind: 'nightstand',
        nameEn: 'Bedside Nightstand',
        nameId: 'Meja Nakas',
        sentenceEn: 'A small bedside lamp glows softly on the wooden nightstand.',
        sentenceId: 'Lampu tidur kecil menyala lembut di atas meja nakas kayu.',
        roomLabel: 'Master Bedroom',
        x: 78,
        y: 666,
        w: 58,
        h: 54,
        solid: true,
      },
      {
        id: 'house_master_wardrobe',
        kind: 'wardrobe',
        nameEn: 'Master Wardrobe',
        nameId: 'Lemari Pakaian Utama',
        sentenceEn: 'Mom and Dad store their neat jackets inside the master wardrobe.',
        sentenceId: 'Mama dan Papa menyimpan jaket rapi mereka di dalam lemari pakaian utama.',
        roomLabel: 'Master Bedroom',
        x: 210,
        y: 718,
        w: 146,
        h: 52,
        solid: true,
      },

      // ==================== CONNECTED HOME GARAGE (GARASI TERHUBUNG) ====================
      {
        id: 'house_toolbox',
        kind: 'toolbox',
        nameEn: 'Garage Toolbox',
        nameId: 'Kotak Perkakas Garasi',
        sentenceEn: 'The red garage toolbox holds a steel wrench and repair tools!',
        sentenceId: 'Kotak perkakas garasi merah menyimpan kunci inggris dan alat perbaikan!',
        roomLabel: 'Home Garage',
        x: 990,
        y: 72,
        w: 132,
        h: 52,
        solid: true,
      },
      {
        id: 'house_family_car',
        kind: 'family_car',
        nameEn: 'Family Car',
        nameId: 'Mobil Keluarga',
        sentenceEn: 'Our blue Family Car is parked safely inside the home garage!',
        sentenceId: 'Mobil Keluarga berwarna biru diparkir dengan aman di dalam garasi rumah!',
        roomLabel: 'Home Garage',
        x: 1094,
        y: 175,
        w: 174,
        h: 276,
        solid: true,
      },
      {
        id: 'house_motorcycle',
        kind: 'motorcycle',
        nameEn: 'Motorcycle',
        nameId: 'Sepeda Motor',
        sentenceEn: 'This sporty red Motorcycle rides fast along the town roads!',
        sentenceId: 'Sepeda Motor merah sporty ini melaju cepat di sepanjang jalan kota!',
        roomLabel: 'Home Garage',
        x: 1146,
        y: 556,
        w: 92,
        h: 170,
        solid: true,
      },
    ],
  },
  school: {
    id: 'school',
    width: INTERIOR_W,
    height: INTERIOR_H,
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
    width: INTERIOR_W,
    height: INTERIOR_H,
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
  { id: 'spawn_wrench_house', itemId: 'wrench', zone: 'house', x: 780, y: 700 },
  { id: 'spawn_key_house', itemId: 'golden_key', zone: 'house', x: 580, y: 700 },
  { id: 'spawn_book_school', itemId: 'blue_book', zone: 'school', x: 112, y: 158 },
  { id: 'spawn_apple_market', itemId: 'apple', zone: 'market', x: 340, y: 176 },
  { id: 'spawn_medicine_market', itemId: 'medicine', zone: 'market', x: 516, y: 176 },
  { id: 'spawn_watering_outside', itemId: 'watering_can', zone: 'outside', x: 880, y: 2410 },
  { id: 'spawn_apple_outside', itemId: 'apple', zone: 'outside', x: 1740, y: 2595 },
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
    bicycle: { x: 845, y: 2320 },
    boat: { x: 2220, y: 1804 },
    scooter: { x: 1610, y: 945 },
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
      x: 555,
      y: 2385,
      homeX: 555,
      homeY: 2385,
      roamRadiusX: 90,
      roamRadiusY: 65,
      tx: 590,
      ty: 2410,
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
      x: 765,
      y: 2445,
      homeX: 765,
      homeY: 2445,
      roamRadiusX: 95,
      roamRadiusY: 65,
      tx: 805,
      ty: 2450,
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
      x: 2040,
      y: 1710,
      homeX: 2040,
      homeY: 1710,
      roamRadiusX: 48,
      roamRadiusY: 95,
      tx: 2035,
      ty: 1660,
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
      x: 1830,
      y: 2520,
      homeX: 1830,
      homeY: 2520,
      roamRadiusX: 150,
      roamRadiusY: 95,
      tx: 1785,
      ty: 2555,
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
    descEn: 'Hold an Apple and greet the Horse at South Adventure Hills to feed it!',
    descId: 'Pegang Apple lalu dekati Horse di Bukit Petualangan Selatan untuk memberinya makan!',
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

export interface NpcReplyOption {
  id: string;
  kenzoEn: string;
  kenzoId: string;
  npcReplyEn: string;
  npcReplyId: string;
}

export interface RoamingNpcConversation {
  topicEn: string;
  topicId: string;
  npcPromptEn: string;
  npcPromptId: string;
  options: NpcReplyOption[];
}

export interface RoamingNpcProfile {
  id: string;
  name: string;
  roleLabel: string;
  voiceProfile: 'female' | 'adult_male' | 'robot';
  accentColor: string;
  conversations: RoamingNpcConversation[];
}

export const ROAMING_NPC_PROFILES: Record<string, RoamingNpcProfile> = {
  bot_maya: {
    id: 'bot_maya',
    name: 'Maya',
    roleLabel: 'Warga Pulau · Suara Ceria',
    voiceProfile: 'female',
    accentColor: '#EC4899',
    conversations: [
      {
        topicEn: 'Greeting & Name',
        topicId: 'Sapaan & Nama',
        npcPromptEn: 'Hi there! I am Maya. What is your name?',
        npcPromptId: 'Hai! Aku Maya. Siapa namamu?',
        options: [
          {
            id: 'maya_1a',
            kenzoEn: 'Hi Maya! My name is Kenzo.',
            kenzoId: 'Hai Maya! Namaku Kenzo.',
            npcReplyEn: 'Nice to meet you, Kenzo! Welcome to our sunny island!',
            npcReplyId: 'Senang bertemu denganmu, Kenzo! Selamat datang di pulau cerah kita!',
          },
          {
            id: 'maya_1b',
            kenzoEn: 'Hello! I am Kenzo, nice to meet you!',
            kenzoId: 'Halo! Aku Kenzo, senang bertemu denganmu!',
            npcReplyEn: 'So nice to meet you too, Kenzo! You are very polite!',
            npcReplyId: 'Senang sekali bertemu denganmu juga, Kenzo! Kamu sangat sopan!',
          },
          {
            id: 'maya_1c',
            kenzoEn: 'Hi! I am Kenzo, and this is my robot cat Until!',
            kenzoId: 'Hai! Aku Kenzo, dan ini kucing robotku Until!',
            npcReplyEn: 'Wow, Until is so cute! Have a wonderful adventure together, Kenzo!',
            npcReplyId: 'Wah, Until lucu sekali! Selamat berpetualang bersama, Kenzo!',
          },
        ],
      },
      {
        topicEn: 'Feelings & Mood',
        topicId: 'Kabar & Perasaan',
        npcPromptEn: 'Hello again, Kenzo! How are you feeling today?',
        npcPromptId: 'Halo lagi, Kenzo! Bagaimana perasaanmu hari ini?',
        options: [
          {
            id: 'maya_2a',
            kenzoEn: 'I am very happy today!',
            kenzoId: 'Aku sangat senang hari ini!',
            npcReplyEn: 'Yay! Seeing your big smile makes me happy too, Kenzo!',
            npcReplyId: 'Hore! Melihat senyum lebar kamu membuatku ikut senang, Kenzo!',
          },
          {
            id: 'maya_2b',
            kenzoEn: 'I am great, thank you! How about you?',
            kenzoId: 'Aku baik sekali, terima kasih! Bagaimana denganmu?',
            npcReplyEn: 'I am feeling wonderful! Thank you for asking so kindly!',
            npcReplyId: 'Aku merasa luar biasa! Terima kasih sudah bertanya dengan ramah!',
          },
          {
            id: 'maya_2c',
            kenzoEn: 'I am excited to learn English!',
            kenzoId: 'Aku bersemangat belajar Bahasa Inggris!',
            npcReplyEn: 'That is the spirit! You are going to learn so many cool words today!',
            npcReplyId: 'Itu baru semangat! Kamu pasti akan belajar banyak kata keren hari ini!',
          },
        ],
      },
      {
        topicEn: 'Favorite Food & Hobby',
        topicId: 'Hobi & Makanan Favorit',
        npcPromptEn: 'Nice to see you, Kenzo! What is your favorite thing to do here?',
        npcPromptId: 'Senang bertemu lagi, Kenzo! Apa hal favoritmu di pulau ini?',
        options: [
          {
            id: 'maya_3a',
            kenzoEn: 'I like riding my red bicycle!',
            kenzoId: 'Aku suka mengendarai sepeda merahku!',
            npcReplyEn: 'Awesome! Riding a bicycle is fast, healthy, and super fun!',
            npcReplyId: 'Keren! Naik sepeda itu cepat, sehat, dan sangat menyenangkan!',
          },
          {
            id: 'maya_3b',
            kenzoEn: 'I love eating sweet red apples!',
            kenzoId: 'Aku suka makan apel merah yang manis!',
            npcReplyEn: 'Yummy! Fresh apples from Town Market give you strong energy!',
            npcReplyId: 'Enak sekali! Apel segar dari Town Market memberimu energi kuat!',
          },
          {
            id: 'maya_3c',
            kenzoEn: 'I like reading English books at Smart School!',
            kenzoId: 'Aku suka membaca buku Bahasa Inggris di Smart School!',
            npcReplyEn: 'Smart choice, Kenzo! Reading books makes your brain super bright!',
            npcReplyId: 'Pilihan pintar, Kenzo! Membaca buku membuat otakmu makin cerdas!',
          },
        ],
      },
      {
        topicEn: 'Weather & Sky',
        topicId: 'Cuaca & Langit',
        npcPromptEn: 'Look up at the sky, Kenzo! How is the weather today?',
        npcPromptId: 'Lihat ke langit, Kenzo! Bagaimana cuaca hari ini?',
        options: [
          {
            id: 'maya_4a',
            kenzoEn: 'It is warm and sunny today!',
            kenzoId: 'Hari ini hangat dan cerah!',
            npcReplyEn: 'Yes! Warm sunny weather is perfect for exploring the island!',
            npcReplyId: 'Benar! Cuaca hangat dan cerah cocok sekali untuk menjelajah pulau!',
          },
          {
            id: 'maya_4b',
            kenzoEn: 'The breeze feels cool and nice!',
            kenzoId: 'Anginnya terasa sejuk dan nyaman!',
            npcReplyEn: 'I love the gentle afternoon breeze too! Let us enjoy our day!',
            npcReplyId: 'Aku juga suka angin sore yang lembut! Ayo nikmati hari ini!',
          },
        ],
      },
      {
        topicEn: 'Daily Activity',
        topicId: 'Aktivitas Harian',
        npcPromptEn: 'Where are you going next on our big island, Kenzo?',
        npcPromptId: 'Ke mana kamu mau pergi selanjutnya di pulau luas ini, Kenzo?',
        options: [
          {
            id: 'maya_5a',
            kenzoEn: 'I am going to talk to Officer Bob!',
            kenzoId: 'Aku mau pergi berbicara dengan Officer Bob!',
            npcReplyEn: 'Good luck with your mission! You can cross the bridge or take the boat!',
            npcReplyId: 'Semoga sukses misinya! Kamu bisa lewat jembatan atau naik perahu!',
          },
          {
            id: 'maya_5b',
            kenzoEn: 'I want to visit the Town Market!',
            kenzoId: 'Aku ingin mengunjungi Pasar Kota!',
            npcReplyEn: 'Say hello to Shopkeeper Luna for me! Maybe you can try new outfits too!',
            npcReplyId: 'Titip salam untuk Shopkeeper Luna ya! Mungkin kamu bisa coba baju baru juga!',
          },
          {
            id: 'maya_5c',
            kenzoEn: 'I am exploring Adventure Hills!',
            kenzoId: 'Aku sedang menjelajahi Bukit Petualangan!',
            npcReplyEn: 'Say hi to the friendly horse in the south meadow! Have fun, Kenzo!',
            npcReplyId: 'Sapa kuda ramah di padang rumput selatan ya! Selamat bersenang-senang, Kenzo!',
          },
        ],
      },
    ],
  },
  bot_rafi: {
    id: 'bot_rafi',
    name: 'Cyclist Rafi',
    roleLabel: 'Pesepeda Taman · Pemandu Jalan',
    voiceProfile: 'adult_male',
    accentColor: '#10B981',
    conversations: [
      {
        topicEn: 'Greeting & Name',
        topicId: 'Sapaan & Perkenalan',
        npcPromptEn: 'Hello, young explorer! I am Rafi. What is your name?',
        npcPromptId: 'Halo, penjelajah muda! Aku Rafi. Siapa namamu?',
        options: [
          {
            id: 'rafi_1a',
            kenzoEn: 'Hello Rafi! My name is Kenzo.',
            kenzoId: 'Halo Rafi! Namaku Kenzo.',
            npcReplyEn: 'Great to meet you, Kenzo! Follow the road signs to explore all four districts!',
            npcReplyId: 'Senang bertemu denganmu, Kenzo! Ikuti papan penunjuk jalan untuk menjelajah 4 distrik!',
          },
          {
            id: 'rafi_1b',
            kenzoEn: 'Good afternoon! I am Kenzo!',
            kenzoId: 'Selamat sore! Aku Kenzo!',
            npcReplyEn: 'Good afternoon, Kenzo! What a polite greeting. Keep it up!',
            npcReplyId: 'Selamat sore, Kenzo! Sapaan yang sangat sopan. Pertahankan ya!',
          },
        ],
      },
      {
        topicEn: 'Feelings & Energy',
        topicId: 'Kabar & Semangat',
        npcPromptEn: 'Hey again, Kenzo! How are you doing today?',
        npcPromptId: 'Hai lagi, Kenzo! Bagaimana kabarmu hari ini?',
        options: [
          {
            id: 'rafi_2a',
            kenzoEn: 'I feel strong and ready!',
            kenzoId: 'Aku merasa kuat dan siap!',
            npcReplyEn: 'Awesome! A strong explorer can finish every English mission!',
            npcReplyId: 'Mantap! Penjelajah yang kuat pasti bisa menuntaskan semua misi Bahasa Inggris!',
          },
          {
            id: 'rafi_2b',
            kenzoEn: 'I am doing well, thank you!',
            kenzoId: 'Kabarku baik, terima kasih!',
            npcReplyEn: 'Glad to hear that, Kenzo! Remember to take breaks and enjoy the view!',
            npcReplyId: 'Senang mendengarnya, Kenzo! Ingat istirahat dan nikmati pemandangannya ya!',
          },
          {
            id: 'rafi_2c',
            kenzoEn: 'I am a little tired, but still happy!',
            kenzoId: 'Aku sedikit lelah, tapi tetap senang!',
            npcReplyEn: 'Riding the scooter in Town Square will make traveling much easier for you!',
            npcReplyId: 'Naik skuter di Town Square akan membuat perjalananmu jauh lebih ringan!',
          },
        ],
      },
      {
        topicEn: 'Favorite Vehicle',
        topicId: 'Kendaraan Favorit',
        npcPromptEn: 'Our island is huge now! Which vehicle do you like best, Kenzo?',
        npcPromptId: 'Pulau kita sekarang luas sekali! Kendaraan mana yang paling kamu suka, Kenzo?',
        options: [
          {
            id: 'rafi_3a',
            kenzoEn: 'I like the fast electric scooter!',
            kenzoId: 'Aku suka skuter listrik yang cepat!',
            npcReplyEn: 'Zoom! The scooter gives plus eighty percent speed across every highway!',
            npcReplyId: 'Wush! Skuter memberi tambahan kecepatan delapan puluh persen di seluruh jalan!',
          },
          {
            id: 'rafi_3b',
            kenzoEn: 'I prefer my trusty bicycle!',
            kenzoId: 'Aku lebih suka sepeda andalanku!',
            npcReplyEn: 'Classic choice! Pedaling your bicycle to Smart School is great exercise!',
            npcReplyId: 'Pilihan klasik! Mengayuh sepeda ke Smart School adalah olahraga yang hebat!',
          },
          {
            id: 'rafi_3c',
            kenzoEn: 'I love sailing the wooden boat!',
            kenzoId: 'Aku suka mendayung perahu kayu!',
            npcReplyEn: 'Sailing on the blue river is peaceful and takes you straight to East Island!',
            npcReplyId: 'Berlayar di sungai biru itu tenang dan langsung membawamu ke East Island!',
          },
        ],
      },
      {
        topicEn: 'Weather & Outdoors',
        topicId: 'Cuaca & Alam',
        npcPromptEn: 'The golden afternoon light looks great today! Do you like exploring outside?',
        npcPromptId: 'Cahaya matahari sore ini bagus sekali! Apakah kamu suka menjelajah di luar?',
        options: [
          {
            id: 'rafi_4a',
            kenzoEn: 'Yes! I love the green trees and hills!',
            kenzoId: 'Ya! Aku suka pepohonan hijau dan bukit-bukitnya!',
            npcReplyEn: 'Me too! Every new Rank region has its own special scenery to discover!',
            npcReplyId: 'Aku juga! Setiap wilayah Rank baru punya pemandangan khas sendiri untuk dijelajahi!',
          },
          {
            id: 'rafi_4b',
            kenzoEn: 'Yes! I also like visiting the buildings!',
            kenzoId: 'Ya! Aku juga suka masuk ke bangunan-bangunannya!',
            npcReplyEn: 'Smart! You can learn lots of furniture words inside your house and school!',
            npcReplyId: 'Pintar! Kamu bisa belajar banyak kosakata perabotan di dalam rumah dan sekolah!',
          },
        ],
      },
    ],
  },
  bot_leo: {
    id: 'bot_leo',
    name: 'Bot Leo',
    roleLabel: 'Robot Penjelajah · Suara Robotik',
    voiceProfile: 'robot',
    accentColor: '#F59E0B',
    conversations: [
      {
        topicEn: 'Robot Greeting',
        topicId: 'Sapaan Robot',
        npcPromptEn: 'Beep boop! Hello friend! I am Bot Leo. What is your name?',
        npcPromptId: 'Bip bup! Halo teman! Aku Bot Leo. Siapa namamu?',
        options: [
          {
            id: 'leo_1a',
            kenzoEn: 'Hi Bot Leo! I am Kenzo!',
            kenzoId: 'Hai Bot Leo! Aku Kenzo!',
            npcReplyEn: 'Beep! Target identified: Kenzo the Smart Explorer! Nice to meet you!',
            npcReplyId: 'Bip! Teridentifikasi: Kenzo si Penjelajah Pintar! Senang bertemu denganmu!',
          },
          {
            id: 'leo_1b',
            kenzoEn: 'Hello robot friend! My name is Kenzo!',
            kenzoId: 'Halo teman robot! Namaku Kenzo!',
            npcReplyEn: 'Circuit smile activated! Welcome to South Adventure Hills, Kenzo!',
            npcReplyId: 'Senyum sirkuit aktif! Selamat datang di Bukit Petualangan Selatan, Kenzo!',
          },
        ],
      },
      {
        topicEn: 'Status & Feelings',
        topicId: 'Kabar & Perasaan',
        npcPromptEn: 'Beep boop, Kenzo! Running mood scan! How are you feeling today?',
        npcPromptId: 'Bip bup, Kenzo! Memindai suasana hati! Bagaimana perasaanmu hari ini?',
        options: [
          {
            id: 'leo_2a',
            kenzoEn: 'I feel awesome and happy!',
            kenzoId: 'Aku merasa luar biasa dan senang!',
            npcReplyEn: 'Scan complete: one hundred percent happiness detected! Keep shining, Kenzo!',
            npcReplyId: 'Pemindaian selesai: terdeteksi seratus persen bahagia! Terus bersinar, Kenzo!',
          },
          {
            id: 'leo_2b',
            kenzoEn: 'I am ready to practice English!',
            kenzoId: 'Aku siap berlatih Bahasa Inggris!',
            npcReplyEn: 'Super power detected! Every English chat upgrades your brain level!',
            npcReplyId: 'Kekuatan super terdeteksi! Setiap obrolan Bahasa Inggris menaikkan level otakmu!',
          },
          {
            id: 'leo_2c',
            kenzoEn: 'I am calm and curious today!',
            kenzoId: 'Aku merasa tenang dan penasaran hari ini!',
            npcReplyEn: 'Curiosity is a scientist superpower! Keep asking questions, Kenzo!',
            npcReplyId: 'Rasa ingin tahu adalah kekuatan super ilmuwan! Teruslah bertanya, Kenzo!',
          },
        ],
      },
      {
        topicEn: 'Favorite Animal',
        topicId: 'Hewan Favorit',
        npcPromptEn: 'Beep! Animals live all over this island! Which animal is your favorite?',
        npcPromptId: 'Bip! Hewan tinggal di seluruh pulau ini! Hewan mana favoritmu?',
        options: [
          {
            id: 'leo_3a',
            kenzoEn: 'I love the strong brown horse!',
            kenzoId: 'Aku suka kuda cokelat yang kuat!',
            npcReplyEn: 'Neigh! Give the horse a sweet red apple nearby to finish a special quest!',
            npcReplyId: 'Hiii! Beri kuda itu apel merah manis di dekat sini untuk menyelesaikan quest spesial!',
          },
          {
            id: 'leo_3b',
            kenzoEn: 'I like the cute cat!',
            kenzoId: 'Aku suka kucing yang lucu!',
            npcReplyEn: 'Meow! Just like your floating robot cat Until! Cats are super clever!',
            npcReplyId: 'Meong! Sama seperti kucing robot melayangmu Until! Kucing sangat pintar!',
          },
          {
            id: 'leo_3c',
            kenzoEn: 'I like the yellow duck by the river!',
            kenzoId: 'Aku suka bebek kuning di dekat sungai!',
            npcReplyEn: 'Quack quack! The duck loves swimming near the wooden boat pier!',
            npcReplyId: 'Kwek kwek! Bebek suka berenang di dekat dermaga perahu kayu!',
          },
        ],
      },
      {
        topicEn: 'Weather & Activity',
        topicId: 'Cuaca & Aktivitas',
        npcPromptEn: 'My weather sensors read clear skies! What activity should we do today?',
        npcPromptId: 'Sensor cuacaku mendeteksi langit cerah! Aktivitas apa yang seru hari ini?',
        options: [
          {
            id: 'leo_4a',
            kenzoEn: 'Let us unlock the Next Rank Gate!',
            kenzoId: 'Ayo buka Gerbang Rank Berikutnya!',
            npcReplyEn: 'Affirmative! Complete missions with Officer Bob and watch Until evolve!',
            npcReplyId: 'Siap laksanakan! Selesaikan misi bersama Officer Bob dan lihat Until berevolusi!',
          },
          {
            id: 'leo_4b',
            kenzoEn: 'Let us earn LexBux for new outfits!',
            kenzoId: 'Ayo kumpulkan LexBux untuk kostum baru!',
            npcReplyEn: 'Beep! Style plus smart buffs! Check out LexBux Shop anytime, Kenzo!',
            npcReplyId: 'Bip! Gaya keren ditambah buff pintar! Cek LexBux Shop kapan saja ya, Kenzo!',
          },
        ],
      },
    ],
  },
  bot_sara: {
    id: 'bot_sara',
    name: 'Farmer Sara',
    roleLabel: 'Petani Sungai · Suara Ceria',
    voiceProfile: 'female',
    accentColor: '#14B8A6',
    conversations: [
      {
        topicEn: 'River Greeting',
        topicId: 'Sapaan Sungai',
        npcPromptEn: 'Hi there! I am Farmer Sara by the river. What is your name?',
        npcPromptId: 'Hai! Aku Farmer Sara di tepi sungai. Siapa namamu?',
        options: [
          {
            id: 'sara_1a',
            kenzoEn: 'Hi Sara! My name is Kenzo.',
            kenzoId: 'Hai Sara! Namaku Kenzo.',
            npcReplyEn: 'Welcome to the riverside, Kenzo! The farm animals are happy to see you!',
            npcReplyId: 'Selamat datang di tepi sungai, Kenzo! Hewan-hewan ternak senang melihatmu!',
          },
          {
            id: 'sara_1b',
            kenzoEn: 'Hello! I am Kenzo, an island explorer!',
            kenzoId: 'Halo! Aku Kenzo, seorang penjelajah pulau!',
            npcReplyEn: 'Awesome! Explorers love paddling the wooden boat across our emerald water!',
            npcReplyId: 'Keren! Para penjelajah suka mendayung perahu kayu menyeberangi sungai zamrud kita!',
          },
        ],
      },
      {
        topicEn: 'Farm & Feelings',
        topicId: 'Kabar di Padang Ternak',
        npcPromptEn: 'Good to see you again, Kenzo! How are you feeling near the farm?',
        npcPromptId: 'Senang bertemu lagi, Kenzo! Bagaimana perasaanmu di dekat peternakan?',
        options: [
          {
            id: 'sara_2a',
            kenzoEn: 'I feel fresh and energetic!',
            kenzoId: 'Aku merasa segar dan bersemangat!',
            npcReplyEn: 'Wonderful! Fresh river air gives everyone great energy!',
            npcReplyId: 'Luar biasa! Udara sungai yang segar memberi semua orang energi hebat!',
          },
          {
            id: 'sara_2b',
            kenzoEn: 'I am happy to see the cute animals!',
            kenzoId: 'Aku senang melihat hewan-hewan yang lucu!',
            npcReplyEn: 'The ducks, chickens, and brown horse love friendly visitors like you!',
            npcReplyId: 'Bebek, ayam, dan kuda cokelat suka pengunjung ramah sepertimu!',
          },
        ],
      },
      {
        topicEn: 'River Transport',
        topicId: 'Transportasi Sungai',
        npcPromptEn: 'How do you like crossing the river to East Island, Kenzo?',
        npcPromptId: 'Bagaimana caramu suka menyeberangi sungai ke East Island, Kenzo?',
        options: [
          {
            id: 'sara_3a',
            kenzoEn: 'I like sailing the wooden boat!',
            kenzoId: 'Aku suka berlayar dengan perahu kayu!',
            npcReplyEn: 'Smart choice! The wooden boat waits right at the pier beside me!',
            npcReplyId: 'Pilihan pintar! Perahu kayu selalu menunggu di dermaga di sampingku!',
          },
          {
            id: 'sara_3b',
            kenzoEn: 'I ride across the Signal Bridge!',
            kenzoId: 'Aku melintas melewati Signal Bridge!',
            npcReplyEn: 'Once Signal Bridge shines green, crossing by scooter or bike is super fast!',
            npcReplyId: 'Saat Signal Bridge menyala hijau, menyeberang naik skuter atau sepeda sangat cepat!',
          },
        ],
      },
    ],
  },
  bot_nova: {
    id: 'bot_nova',
    name: 'Cyber Nova',
    roleLabel: 'Ilmuwan Langit · Suara Robotik',
    voiceProfile: 'robot',
    accentColor: '#8B5CF6',
    conversations: [
      {
        topicEn: 'Citadel Greeting',
        topicId: 'Sapaan Benteng Langit',
        npcPromptEn: 'Greetings, explorer! I am Cyber Nova. Are you ready to speak English with me?',
        npcPromptId: 'Salam, penjelajah! Aku Cyber Nova. Apakah kamu siap berbicara Bahasa Inggris denganku?',
        options: [
          {
            id: 'nova_1a',
            kenzoEn: 'Yes! My name is Kenzo, and I am ready!',
            kenzoId: 'Ya! Namaku Kenzo, dan aku siap!',
            npcReplyEn: 'System check complete! Kenzo and Until make an unstoppable English team!',
            npcReplyId: 'Pemeriksaan sistem selesai! Kenzo dan Until adalah tim Bahasa Inggris yang tak terhentikan!',
          },
          {
            id: 'nova_1b',
            kenzoEn: 'Hello Cyber Nova! Nice to meet you here!',
            kenzoId: 'Halo Cyber Nova! Senang bertemu denganmu di sini!',
            npcReplyEn: 'Pleasure to meet you too, Kenzo! Officer Bob is just east of this plaza!',
            npcReplyId: 'Senang bertemu denganmu juga, Kenzo! Officer Bob ada tepat di sebelah timur alun-alun ini!',
          },
        ],
      },
      {
        topicEn: 'Tech & Learning',
        topicId: 'Teknologi & Belajar',
        npcPromptEn: 'Beep! How is your English adventure going so far, Kenzo?',
        npcPromptId: 'Bip! Bagaimana petualangan Bahasa Inggrismu sejauh ini, Kenzo?',
        options: [
          {
            id: 'nova_2a',
            kenzoEn: 'It is exciting and I learn new words daily!',
            kenzoId: 'Sangat seru dan aku belajar kata baru setiap hari!',
            npcReplyEn: 'Excellent data! Daily practice unlocks higher Ranks and upgrades Until!',
            npcReplyId: 'Data luar biasa! Latihan harian membuka Rank lebih tinggi dan meningkatkan Until!',
          },
          {
            id: 'nova_2b',
            kenzoEn: 'I love solving missions with Until!',
            kenzoId: 'Aku suka menyelesaikan misi bersama Until!',
            npcReplyEn: 'Until is an impressive companion! Keep pushing toward Rank Pro!',
            npcReplyId: 'Until adalah teman yang mengagumkan! Terus melaju menuju Rank Pro!',
          },
        ],
      },
    ],
  },
  bot_ranger_kai: {
    id: 'bot_ranger_kai',
    name: 'Ranger Kai',
    roleLabel: 'Penjelajah Explorer Ridge · Jembatan & Kincir Angin',
    voiceProfile: 'adult_male',
    accentColor: '#16A34A',
    conversations: [
      {
        topicEn: 'Explorer Ridge & Highland Stream',
        topicId: 'Explorer Ridge & Sungai Pegunungan',
        npcPromptEn: 'Welcome to Explorer Ridge, Kenzo! Look at our wooden bridge over the blue highland stream and the spinning windmill. Are you ready to explore?',
        npcPromptId: 'Selamat datang di Explorer Ridge, Kenzo! Lihat jembatan kayu di atas sungai biru pegunungan dan kincir angin yang berputar. Siap menjelajah?',
        options: [
          {
            id: 'kai_1a',
            kenzoEn: 'Yes, Ranger Kai! The blue river and wooden bridge look amazing!',
            kenzoId: 'Siap, Ranger Kai! Sungai biru dan jembatan kayunya keren sekali!',
            npcReplyEn: 'That is the Explorer spirit! Walk across the wooden bridge and visit our expedition tents up ahead!',
            npcReplyId: 'Itulah semangat Explorer! Seberangi jembatan kayu dan kunjungi tenda ekspedisi kita di depan!',
          },
          {
            id: 'kai_1b',
            kenzoEn: 'How does the tall windmill keep spinning so smoothly?',
            kenzoId: 'Bagaimana kincir angin tinggi itu bisa terus berputar dengan halus?',
            npcReplyEn: 'Fresh mountain wind turns the wooden blades to generate clean energy for Explorer Ridge!',
            npcReplyId: 'Angin pegunungan yang segar memutar bilah kayu untuk menghasilkan energi bersih bagi Explorer Ridge!',
          },
        ],
      },
      {
        topicEn: 'Campfire & Nature Safety',
        topicId: 'Perkemahan & Cinta Alam',
        npcPromptEn: 'When we camp near the highland pine hills, what is the golden rule of a smart Explorer?',
        npcPromptId: 'Saat kita berkemah dekat bukit pinus pegunungan, apa aturan emas seorang Explorer pintar?',
        options: [
          {
            id: 'kai_2a',
            kenzoEn: 'Keep nature clean and protect the trees and animals!',
            kenzoId: 'Jaga kebersihan alam serta lindungi pepohonan dan hewan!',
            npcReplyEn: 'Spot on, Kenzo! Clean forests and rivers keep Explorer Ridge bright and healthy for everyone!',
            npcReplyId: 'Tepat sekali, Kenzo! Hutan dan sungai yang bersih menjaga Explorer Ridge tetap indah dan sehat untuk semua!',
          },
          {
            id: 'kai_2b',
            kenzoEn: 'Always check the compass and help our fellow explorers!',
            kenzoId: 'Selalu cek kompas dan bantu sesama penjelajah!',
            npcReplyEn: 'Great teamwork! Helping friends makes every climb up the mountain twice as fun!',
            npcReplyId: 'Kerja sama yang hebat! Membantu teman membuat setiap pendakian gunung terasa dua kali lebih seru!',
          },
        ],
      },
    ],
  },
  bot_captain_zara: {
    id: 'bot_captain_zara',
    name: 'Captain Zara',
    roleLabel: 'Penjaga Mercusuar Explorer Ridge · Pemandu Arah',
    voiceProfile: 'female',
    accentColor: '#0EA5E9',
    conversations: [
      {
        topicEn: 'Lookout Lighthouse & Horizon',
        topicId: 'Mercusuar Pandang & Cakrawala',
        npcPromptEn: 'Ahoy, Kenzo! From this Lookout Lighthouse, you can see Spawn Valley far below and Adventurer Tech Plaza shining above us!',
        npcPromptId: 'Ahoy, Kenzo! Dari Mercusuar Pandang ini, kamu bisa melihat Spawn Valley jauh di bawah dan Adventurer Tech Plaza bersinar di atas kita!',
        options: [
          {
            id: 'zara_1a',
            kenzoEn: 'The view from Explorer Ridge is breathtaking, Captain Zara!',
            kenzoId: 'Pemandangan dari Explorer Ridge luar biasa indah, Captain Zara!',
            npcReplyEn: 'Wait until you unlock fifty missions and walk up the neon cyber ramp to Adventurer Tech Plaza!',
            npcReplyId: 'Tunggu sampai kamu menuntaskan lima puluh misi dan naik tanjakan siber neon ke Adventurer Tech Plaza!',
          },
          {
            id: 'zara_1b',
            kenzoEn: 'Why does the lighthouse beacon spin around at the top?',
            kenzoId: 'Kenapa lampu mercusuar di puncak terus berputar?',
            npcReplyEn: 'A bright rotating beacon guides every explorer safely home, day or night!',
            npcReplyId: 'Lampu suar terang yang berputar memandu setiap penjelajah pulang dengan aman, siang maupun malam!',
          },
        ],
      },
    ],
  },
  bot_tech_aria: {
    id: 'bot_tech_aria',
    name: 'Tech Aria',
    roleLabel: 'Insinyur Adventurer Tech Plaza · Monumen Globe',
    voiceProfile: 'female',
    accentColor: '#06B6D4',
    conversations: [
      {
        topicEn: 'Holographic Globe & Future Tech',
        topicId: 'Globe Hologram & Teknologi Masa Depan',
        npcPromptEn: 'Greetings, Adventurer Kenzo! Welcome to Adventurer Tech Plaza! Look at our spinning Holographic Globe—English connects people across the entire planet!',
        npcPromptId: 'Salam, Adventurer Kenzo! Selamat datang di Adventurer Tech Plaza! Lihat Globe Hologram yang berputar—Bahasa Inggris menghubungkan orang di seluruh planet!',
        options: [
          {
            id: 'aria_1a',
            kenzoEn: 'That glowing globe and the cyan reflection pools look futuristic!',
            kenzoId: 'Globe bercahaya dan kolam pantul biru cyan itu terlihat futuristik sekali!',
            npcReplyEn: 'Yes! Here in Tech Plaza, clean geometric architecture meets luminous crystal gardens and bright ideas!',
            npcReplyId: 'Benar! Di Tech Plaza, arsitektur geometris bersih berpadu dengan taman kristal bercahaya dan ide-ide cemerlang!',
          },
          {
            id: 'aria_1b',
            kenzoEn: 'I want to learn English so I can build smart technology too!',
            kenzoId: 'Aku ingin belajar Bahasa Inggris agar bisa membuat teknologi pintar juga!',
            npcReplyEn: 'Awesome dream, Kenzo! English is the main language of science, coding, and global innovation!',
            npcReplyId: 'Impian hebat, Kenzo! Bahasa Inggris adalah bahasa utama sains, pemrograman, dan inovasi global!',
          },
        ],
      },
    ],
  },
  bot_prof_pixel: {
    id: 'bot_prof_pixel',
    name: 'Prof. Pixel',
    roleLabel: 'Ilmuwan Robot Tech Plaza · Taman Kristal',
    voiceProfile: 'robot',
    accentColor: '#38BDF8',
    conversations: [
      {
        topicEn: 'Energy Crystals & Smart Science',
        topicId: 'Kristal Energi & Sains Cerdas',
        npcPromptEn: 'Beep-boop! Welcome to the Crystal Gardens, Kenzo! My sensors show your English vocabulary energy is rising rapidly!',
        npcPromptId: 'Bip-bup! Selamat datang di Taman Kristal, Kenzo! Sensorku mendeteksi energi kosakata Bahasa Inggrismu meningkat pesat!',
        options: [
          {
            id: 'pixel_1a',
            kenzoEn: 'Thank you, Prof. Pixel! What powers these glowing energy pillars?',
            kenzoId: 'Terima kasih, Prof. Pixel! Apa yang menyalakan pilar energi bercahaya ini?',
            npcReplyEn: 'Pure curiosity and smart learning! Complete seventy-five missions to unlock the Golden Citadel above the clouds!',
            npcReplyId: 'Rasa ingin tahu murni dan semangat belajar cerdas! Selesaikan tujuh puluh lima misi untuk membuka Istana Emas di atas awan!',
          },
          {
            id: 'pixel_1b',
            kenzoEn: 'Look at my robot cat Until—it evolved as my Rank went up!',
            kenzoId: 'Lihat kucing robotku Until—dia berevolusi saat Rank-ku naik!',
            npcReplyEn: 'Fascinating! At Rank PRO, Until awakens golden royal armor and a shining crystal halo!',
            npcReplyId: 'Menakjubkan! Di Rank PRO, Until membangkitkan zirah emas megah dan halo kristal bercahaya!',
          },
        ],
      },
    ],
  },
  bot_guard_aurelia: {
    id: 'bot_guard_aurelia',
    name: 'Captain Aurelia',
    roleLabel: 'Pengawal Kehormatan PRO Golden Citadel · Balkon',
    voiceProfile: 'female',
    accentColor: '#F59E0B',
    conversations: [
      {
        topicEn: 'Honor Balcony Above the Clouds',
        topicId: 'Balkon Kehormatan di Atas Awan',
        npcPromptEn: 'Hail, PRO Champion Kenzo! Stand upon the Golden Honor Balcony and look down through the clouds at Spawn Valley—look how far your hard work brought you!',
        npcPromptId: 'Salam, Juara PRO Kenzo! Berdirilah di Balkon Kehormatan Emas dan pandang ke bawah menembus awan ke arah Spawn Valley—lihat betapa jauh kerja kerasmu membawamu!',
        options: [
          {
            id: 'aurelia_1a',
            kenzoEn: 'I can see all four zones from up here! Every mission was worth it!',
            kenzoId: 'Aku bisa melihat keempat zona dari sini! Setiap misi benar-benar sepadan!',
            npcReplyEn: 'Indeed! From NOOB in Spawn Valley to PRO above the clouds, you are an inspiration to every young learner!',
            npcReplyId: 'Benar sekali! Dari NOOB di Spawn Valley hingga PRO di atas awan, kamu adalah inspirasi bagi setiap pelajar muda!',
          },
          {
            id: 'aurelia_1b',
            kenzoEn: 'Thank you, Captain Aurelia! I will keep practicing until Mission 100!',
            kenzoId: 'Terima kasih, Captain Aurelia! Aku akan terus berlatih sampai Misi ke-100!',
            npcReplyEn: 'Walk proudly down the crimson red carpet toward Grand Sage Orion and the Golden Palace!',
            npcReplyId: 'Melangkahlah dengan bangga di atas karpet merah menuju Grand Sage Orion dan Istana Emas!',
          },
        ],
      },
    ],
  },
  bot_sage_orion: {
    id: 'bot_sage_orion',
    name: 'Grand Sage Orion',
    roleLabel: 'Mahaguru Istana Emas · PRO Golden Citadel',
    voiceProfile: 'adult_male',
    accentColor: '#EAB308',
    conversations: [
      {
        topicEn: 'Mastery of English & Kindness',
        topicId: 'Penguasaan Bahasa Inggris & Kebaikan',
        npcPromptEn: 'Welcome to the Golden Palace, Kenzo! Only the most dedicated learners climb seventy-five meters into the sky. Tell me, what makes a true PRO Champion?',
        npcPromptId: 'Selamat datang di Istana Emas, Kenzo! Hanya pelajar paling tekun yang mendaki tujuh puluh lima meter ke langit. Katakan, apa ciri seorang Juara PRO sejati?',
        options: [
          {
            id: 'orion_1a',
            kenzoEn: 'Speaking kindly, never giving up, and helping new players learn!',
            kenzoId: 'Berbicara santun, pantang menyerah, dan membantu pemain baru belajar!',
            npcReplyEn: 'Magnificent wisdom, Kenzo! True mastery shines brightest when we share knowledge with a kind heart!',
            npcReplyId: 'Kebijaksanaan yang luar biasa, Kenzo! Kepintaran sejati bersinar paling terang saat kita berbagi ilmu dengan hati yang baik!',
          },
          {
            id: 'orion_1b',
            kenzoEn: 'Practicing English every day with curiosity and joy!',
            kenzoId: 'Berlatih Bahasa Inggris setiap hari dengan rasa ingin tahu dan gembira!',
            npcReplyEn: 'Bravo, Champion! May your journey in Si Utuh Pintar stay bright and full of wonderful discoveries!',
            npcReplyId: 'Luar biasa, Juara! Semoga perjalananmu di Si Utuh Pintar selalu cerah dan penuh penemuan menakjubkan!',
          },
        ],
      },
    ],
  },
  shopkeeper_luna: {
    id: 'shopkeeper_luna',
    name: 'Luna',
    roleLabel: 'Pemilik Town Market · Penjaga Toko LexBux',
    voiceProfile: 'female',
    accentColor: '#F59E0B',
    conversations: [
      {
        topicEn: 'Welcome to Town Market',
        topicId: 'Selamat Datang di Town Market',
        npcPromptEn: 'Welcome to Town Market, Kenzo! We have fresh red apples, cool outfits, and shiny LexBux accessories. How can I help you today?',
        npcPromptId: 'Selamat datang di Town Market, Kenzo! Kami punya apel merah segar, kostum keren, dan aksesori LexBux berkilau. Ada yang bisa kubantu hari ini?',
        options: [
          {
            id: 'luna_1a',
            kenzoEn: 'Hi Luna! I am saving LexBux coins from my English missions!',
            kenzoId: 'Hai Luna! Aku sedang menabung koin LexBux dari misi Bahasa Inggrisku!',
            npcReplyEn: 'Smart shopper, Kenzo! You can tap the Shop button anytime to try on hats, wings, and outfits in 3D!',
            npcReplyId: 'Pembeli cerdas, Kenzo! Kamu bisa ketuk tombol Shop kapan saja untuk mencoba topi, sayap, dan kostum secara 3D!',
          },
          {
            id: 'luna_1b',
            kenzoEn: 'Your market looks so neat and colorful, Luna!',
            kenzoId: 'Tokomu terlihat sangat rapi dan penuh warna, Luna!',
            npcReplyEn: 'Thank you so much, Kenzo! Remember to check the fruit stand for red apples if Ms. Clara or the brown horse needs one!',
            npcReplyId: 'Terima kasih banyak, Kenzo! Jangan lupa cek rak buah untuk apel merah jika Ms. Clara atau kuda cokelat membutuhkannya!',
          },
        ],
      },
    ],
  },
  bot_fisherman: {
    id: 'bot_fisherman',
    name: 'Fisherman Budi',
    roleLabel: 'Pemancing Dermaga · Spawn Valley',
    voiceProfile: 'adult_male',
    accentColor: '#0EA5E9',
    conversations: [
      {
        topicEn: 'River Pier & Fishing',
        topicId: 'Dermaga Sungai & Memancing',
        npcPromptEn: 'Ahoy, Kenzo! The blue river is calm today. Do you enjoy watching the boats and fish from this wooden pier?',
        npcPromptId: 'Ahoy, Kenzo! Sungai birunya tenang hari ini. Apakah kamu suka melihat perahu dan ikan dari dermaga kayu ini?',
        options: [
          {
            id: 'fish_1a',
            kenzoEn: 'Yes, Fisherman Budi! The river looks sparkling and peaceful!',
            kenzoId: 'Ya, Pak Nelayan Budi! Sungainya tampak berkilau dan damai!',
            npcReplyEn: 'Haha, great eyes! Cast a fishing line anytime or sail the wooden boat across to East Island!',
            npcReplyId: 'Haha, mata yang jeli! Lempar kail kapan saja atau naik perahu kayu ke East Island!',
          },
          {
            id: 'fish_1b',
            kenzoEn: 'I want to learn English words about boats and water!',
            kenzoId: 'Aku ingin belajar kosakata Bahasa Inggris tentang perahu dan air!',
            npcReplyEn: 'Wonderful! Remember: pier, boat, paddle, river, and fishing rod!',
            npcReplyId: 'Hebat! Ingat ya: pier (dermaga), boat (perahu), paddle (dayung), river (sungai), dan fishing rod (pancing)!',
          },
        ],
      },
    ],
  },
  bot_botanist_lina: {
    id: 'bot_botanist_lina',
    name: 'Botanist Lina',
    roleLabel: 'Ahli Botani · Explorer Ridge',
    voiceProfile: 'female',
    accentColor: '#10B981',
    conversations: [
      {
        topicEn: 'Highland Flowers & Herbs',
        topicId: 'Bunga & Tanaman Dataran Tinggi',
        npcPromptEn: 'Welcome to Explorer Ridge, Kenzo! Notice how bright and tall the wildflowers grow up here in the mountain breeze?',
        npcPromptId: 'Selamat datang di Explorer Ridge, Kenzo! Lihat betapa cerah dan tingginya bunga liar tumbuh di angin pegunungan ini?',
        options: [
          {
            id: 'lina_1a',
            kenzoEn: 'Yes, Botanist Lina! Clean mountain rain helps every plant bloom!',
            kenzoId: 'Ya, Botanist Lina! Hujan gunung yang bersih membantu semua tanaman mekar!',
            npcReplyEn: 'Brilliant answer, Explorer! Healthy soil, sunlight, and fresh water keep this whole ridge alive!',
            npcReplyId: 'Jawaban brilian, Explorer! Tanah subur, sinar matahari, dan air segar menjaga seluruh bukit ini tetap hidup!',
          },
        ],
      },
    ],
  },
  bot_river_tono: {
    id: 'bot_river_tono',
    name: 'River Guide Tono',
    roleLabel: 'Pemandu Sungai · Explorer Ridge',
    voiceProfile: 'adult_male',
    accentColor: '#0284C7',
    conversations: [
      {
        topicEn: 'Highland Stream & Wooden Bridge',
        topicId: 'Sungai Pegunungan & Jembatan Kayu',
        npcPromptEn: 'Hey Explorer Kenzo! Listen to the mountain stream flowing right beneath the Highland Wooden Bridge!',
        npcPromptId: 'Hai Explorer Kenzo! Dengarkan gemericik aliran sungai pegunungan tepat di bawah Jembatan Kayu Dataran Tinggi!',
        options: [
          {
            id: 'tono_1a',
            kenzoEn: 'The stream sounds refreshing! Thanks for guiding explorers across!',
            kenzoId: 'Aliran sungainya terdengar menyegarkan! Terima kasih sudah memandu para penjelajah!',
            npcReplyEn: 'Anytime, Kenzo! Keep practicing English directions and you will master every trail!',
            npcReplyId: 'Kapan saja, Kenzo! Terus latih arah Bahasa Inggris dan kamu akan menguasai setiap jalur!',
          },
        ],
      },
    ],
  },
  bot_engineer_ken: {
    id: 'bot_engineer_ken',
    name: 'Engineer Ken',
    roleLabel: 'Insinyur Robotika · Adventurer Tech Plaza',
    voiceProfile: 'adult_male',
    accentColor: '#6366F1',
    conversations: [
      {
        topicEn: 'Clean Energy & Smart Grids',
        topicId: 'Energi Bersih & Jaringan Pintar',
        npcPromptEn: 'Welcome to Adventurer Tech Plaza, Kenzo! Every glowing neon tower here runs on clean solar and wind energy.',
        npcPromptId: 'Selamat datang di Adventurer Tech Plaza, Kenzo! Setiap menara neon bercahaya di sini ditenagai energi surya dan angin yang bersih.',
        options: [
          {
            id: 'ken_1a',
            kenzoEn: 'That is awesome, Engineer Ken! Clean technology protects our island!',
            kenzoId: 'Keren sekali, Engineer Ken! Teknologi bersih melindungi pulau kita!',
            npcReplyEn: 'Spoken like a true future inventor! Keep sharpening your English grammar and tech vocabulary!',
            npcReplyId: 'Diucapkan layaknya penemu masa depan sejati! Terus asah tata bahasa dan kosakata teknologimu!',
          },
        ],
      },
    ],
  },
  bot_stylist_nia: {
    id: 'bot_stylist_nia',
    name: 'Stylist Nia',
    roleLabel: 'Desainer Gaya 3D · Adventurer Tech Plaza',
    voiceProfile: 'female',
    accentColor: '#EC4899',
    conversations: [
      {
        topicEn: 'Avatar Fashion & Creativity',
        topicId: 'Gaya Avatar & Kreativitas',
        npcPromptEn: 'Hi trendsetter Kenzo! Have you tried any cyber helmets, layered hairstyles, or glowing wings in the LexBux Shop?',
        npcPromptId: 'Hai trendsetter Kenzo! Sudah mencoba helm cyber, rambut berlapis, atau sayap bercahaya di LexBux Shop?',
        options: [
          {
            id: 'nia_1a',
            kenzoEn: 'Yes, Stylist Nia! Mixing outfits and learning English is super fun!',
            kenzoId: 'Sudah, Stylist Nia! Memadukan kostum sambil belajar Bahasa Inggris sangat seru!',
            npcReplyEn: 'Love your confidence, Kenzo! Expressing yourself in English is the coolest style of all!',
            npcReplyId: 'Suka sekali percaya dirimu, Kenzo! Mengekspresikan diri dalam Bahasa Inggris adalah gaya paling keren!',
          },
        ],
      },
    ],
  },
  bot_archivist_lyra: {
    id: 'bot_archivist_lyra',
    name: 'Archivist Lyra',
    roleLabel: 'Penjaga Arsip Emas · PRO Golden Citadel',
    voiceProfile: 'female',
    accentColor: '#A855F7',
    conversations: [
      {
        topicEn: 'Golden Citadel Chronicles',
        topicId: 'Kronik Benteng Emas',
        npcPromptEn: 'Greetings, Champion Kenzo! Every unique mission you complete is recorded forever in the Golden Citadel Archives.',
        npcPromptId: 'Salam, Juara Kenzo! Setiap misi unik yang kamu selesaikan tercatat selamanya di Arsip Benteng Emas.',
        options: [
          {
            id: 'lyra_1a',
            kenzoEn: 'Thank you, Archivist Lyra! I am excited to reach one hundred unique missions!',
            kenzoId: 'Terima kasih, Archivist Lyra! Aku bersemangat mencapai seratus misi unik!',
            npcReplyEn: 'Your dedication inspires every learner across all four floating zones, Kenzo!',
            npcReplyId: 'Dedikasimu menginspirasi setiap pelajar di keempat zona melayang, Kenzo!',
          },
        ],
      },
    ],
  },
  bot_herald_atlas: {
    id: 'bot_herald_atlas',
    name: 'Herald Atlas',
    roleLabel: 'Pembawa Panji Juara · PRO Golden Citadel',
    voiceProfile: 'adult_male',
    accentColor: '#D97706',
    conversations: [
      {
        topicEn: 'Honor Balcony & World View',
        topicId: 'Balkon Kehormatan & Pemandangan Dunia',
        npcPromptEn: 'Hail, PRO Champion Kenzo! From the Golden Honor Balcony you can look down across every tier you conquered!',
        npcPromptId: 'Salam, Juara PRO Kenzo! Dari Balkon Kehormatan Emas kamu bisa memandang seluruh tingkat dunia yang telah kamu taklukkan!',
        options: [
          {
            id: 'atlas_1a',
            kenzoEn: 'The view is breathtaking, Herald Atlas! What an unforgettable English journey!',
            kenzoId: 'Pemandangannya menakjubkan, Herald Atlas! Perjalanan Bahasa Inggris yang tak terlupakan!',
            npcReplyEn: 'Carry that pride and kindness with you everywhere you speak English, Legend!',
            npcReplyId: 'Bawalah kebanggaan dan kebaikan itu ke mana pun kamu berbicara Bahasa Inggris, Legenda!',
          },
        ],
      },
    ],
  },
};

const REGIONAL_NPC_CONVERSATIONS: Record<
  Exclude<WorldRegionId, 'spawn_island'>,
  RoamingNpcConversation[]
> = {
  // EXPLORER (Rank 1): Animals, Directions, River & Transportation
  emerald_river: [
    {
      topicEn: 'Directions & Landmarks',
      topicId: 'Arah Jalan & Lokasi',
      npcPromptEn: 'Welcome to Emerald River, Kenzo! Which way should we go to reach the Boat Pier?',
      npcPromptId: 'Selamat datang di Emerald River, Kenzo! Ke arah mana kita harus pergi untuk mencapai Dermaga Perahu?',
      options: [
        {
          id: 'er_1a',
          kenzoEn: 'Go straight east toward the blue river!',
          kenzoId: 'Jalan lurus ke timur menuju sungai biru!',
          npcReplyEn: 'Spot on, Explorer! Going straight east takes you right to the wooden pier!',
          npcReplyId: 'Tepat sekali, Explorer! Jalan lurus ke timur membawamu langsung ke dermaga kayu!',
        },
        {
          id: 'er_1b',
          kenzoEn: 'Follow the road south of Signal Bridge!',
          kenzoId: 'Ikuti jalan di selatan Signal Bridge!',
          npcReplyEn: 'Great map reading, Kenzo! You know your compass directions very well!',
          npcReplyId: 'Kemampuan membaca peta yang hebat, Kenzo! Kamu sangat paham arah mata angin!',
        },
        {
          id: 'er_1c',
          kenzoEn: 'Turn right near the green riverbank!',
          kenzoId: 'Belok kanan di dekat tepi sungai hijau!',
          npcReplyEn: 'Nice directions! Turning right along the riverbank leads straight to the boat!',
          npcReplyId: 'Petunjuk arah yang bagus! Belok kanan menyusuri tepi sungai langsung menuju perahu!',
        },
      ],
    },
    {
      topicEn: 'Farm Animals & Care',
      topicId: 'Hewan Ternak & Perawatan',
      npcPromptEn: 'The animals on Emerald Farm look hungry today! How can we help the brown horse?',
      npcPromptId: 'Hewan-hewan di Emerald Farm tampak lapar hari ini! Bagaimana cara kita membantu kuda cokelat?',
      options: [
        {
          id: 'er_2a',
          kenzoEn: 'We can bring a sweet red apple from the market!',
          kenzoId: 'Kita bisa membawa apel merah manis dari pasar!',
          npcReplyEn: 'Brilliant idea! The brown horse loves crunchy red apples and rewards kind explorers!',
          npcReplyId: 'Ide cemerlang! Kuda cokelat suka apel merah renyah dan menghargai penjelajah baik hati!',
        },
        {
          id: 'er_2b',
          kenzoEn: 'We should greet the horse gently and feed it!',
          kenzoId: 'Kita sebaiknya menyapa kuda dengan lembut dan memberinya makan!',
          npcReplyEn: 'Being gentle with farm animals shows true Explorer kindness, Kenzo!',
          npcReplyId: 'Bersikap lembut pada hewan ternak menunjukkan kebaikan sejati seorang Explorer, Kenzo!',
        },
        {
          id: 'er_2c',
          kenzoEn: 'Let us cross the river and visit the east meadow!',
          kenzoId: 'Ayo seberangi sungai dan kunjungi padang rumput timur!',
          npcReplyEn: 'Awesome! The ducks, chickens, and horse are waiting in the sunny meadow!',
          npcReplyId: 'Mantap! Bebek, ayam, dan kuda sedang menunggu di padang rumput yang cerah!',
        },
      ],
    },
    {
      topicEn: 'Smart Transportation',
      topicId: 'Transportasi Cerdas',
      npcPromptEn: 'To travel across Emerald River and Farm quickly, which transportation works best?',
      npcPromptId: 'Untuk bepergian melintasi Emerald River dan Peternakan dengan cepat, transportasi apa yang paling cocok?',
      options: [
        {
          id: 'er_3a',
          kenzoEn: 'A wooden boat is best for crossing the wide river!',
          kenzoId: 'Perahu kayu paling cocok untuk menyeberangi sungai yang lebar!',
          npcReplyEn: 'Exactly! Boats glide smoothly across water even when the bridge is busy!',
          npcReplyId: 'Tepat! Perahu meluncur mulus di atas air bahkan saat jembatan sedang sibuk!',
        },
        {
          id: 'er_3b',
          kenzoEn: 'A bicycle is great for riding along the farm roads!',
          kenzoId: 'Sepeda sangat bagus untuk menyusuri jalanan peternakan!',
          npcReplyEn: 'Yes! Pedaling a bicycle keeps you healthy and lets you enjoy the river breeze!',
          npcReplyId: 'Benar! Mengayuh sepeda membuatmu sehat dan bisa menikmati angin sungai!',
        },
        {
          id: 'er_3c',
          kenzoEn: 'An electric scooter helps me reach every bridge fast!',
          kenzoId: 'Skuter listrik membantuku mencapai setiap jembatan dengan cepat!',
          npcReplyEn: 'Super smart! With plus eighty percent speed, you can explore every corner!',
          npcReplyId: 'Sangat pintar! Dengan tambahan kecepatan 80%, kamu bisa menjelajah setiap sudut!',
        },
      ],
    },
    {
      topicEn: 'River Ecosystem',
      topicId: 'Alam & Sungai Zamrud',
      npcPromptEn: 'Why is it important to keep Emerald River clean and sparkling, Kenzo?',
      npcPromptId: 'Mengapa penting menjaga Emerald River tetap bersih dan berkilau, Kenzo?',
      options: [
        {
          id: 'er_4a',
          kenzoEn: 'Because ducks and fish need clean water to live!',
          kenzoId: 'Karena bebek dan ikan membutuhkan air bersih untuk hidup!',
          npcReplyEn: 'What a thoughtful answer! Protecting nature keeps every animal safe and happy!',
          npcReplyId: 'Jawaban yang sangat bijak! Menjaga alam membuat semua hewan aman dan bahagia!',
        },
        {
          id: 'er_4b',
          kenzoEn: 'So the farm trees and grass can grow green and tall!',
          kenzoId: 'Agar pepohonan dan rumput peternakan bisa tumbuh hijau dan tinggi!',
          npcReplyEn: 'That is right, Kenzo! Clean water feeds the whole island ecosystem!',
          npcReplyId: 'Benar sekali, Kenzo! Air bersih memberi kehidupan bagi seluruh ekosistem pulau!',
        },
      ],
    },
  ],

  // ADVENTURER (Rank 2): Shopping, School, Polite Requests & Daily City Life
  metro_town: [
    {
      topicEn: 'Shopping at Town Market',
      topicId: 'Belanja di Town Market',
      npcPromptEn: 'Welcome to Metro Smart Town, Kenzo! What would you like to buy at the shop today?',
      npcPromptId: 'Selamat datang di Metro Smart Town, Kenzo! Apa yang ingin kamu beli di toko hari ini?',
      options: [
        {
          id: 'mt_1a',
          kenzoEn: 'I would like to buy a cool outfit with my LexBux!',
          kenzoId: 'Aku ingin membeli kostum keren dengan LexBux milikku!',
          npcReplyEn: 'Very polite English! Remember you can use Try On in LexBux Shop before buying!',
          npcReplyId: 'Bahasa Inggris yang sangat sopan! Ingat kamu bisa pakai fitur Coba di LexBux Shop sebelum beli!',
        },
        {
          id: 'mt_1b',
          kenzoEn: 'Could I have a fresh red apple for Ms. Clara, please?',
          kenzoId: 'Bolehkah aku minta apel merah segar untuk Ms. Clara, tolong?',
          npcReplyEn: 'Wonderful manners, Adventurer! Using "Could I have... please?" sounds just like a native speaker!',
          npcReplyId: 'Sopan santun yang hebat, Adventurer! Menggunakan "Could I have... please?" terdengar sangat fasih!',
        },
        {
          id: 'mt_1c',
          kenzoEn: 'I am saving my coins for turbo shoes and special effects!',
          kenzoId: 'Aku sedang menabung koinku untuk sepatu turbo dan efek spesial!',
          npcReplyEn: 'Smart budgeting, Kenzo! Saving coins from missions helps you unlock awesome buffs!',
          npcReplyId: 'Pengelolaan koin yang pintar, Kenzo! Menabung dari misi membantumu membuka buff keren!',
        },
      ],
    },
    {
      topicEn: 'Smart School Subjects',
      topicId: 'Pelajaran di Smart School',
      npcPromptEn: 'Smart School is right around the corner! Which school activity do you enjoy most, Kenzo?',
      npcPromptId: 'Smart School ada tepat di dekat sini! Aktivitas sekolah apa yang paling kamu sukai, Kenzo?',
      options: [
        {
          id: 'mt_2a',
          kenzoEn: 'I enjoy practicing English conversations with my friends!',
          kenzoId: 'Aku suka berlatih percakapan Bahasa Inggris bersama teman-temanku!',
          npcReplyEn: 'Awesome! Speaking together every day makes your English pronunciation super clear!',
          npcReplyId: 'Luar biasa! Berbicara bersama setiap hari membuat pelafalan Bahasa Inggrismu makin jelas!',
        },
        {
          id: 'mt_2b',
          kenzoEn: 'I like reading science and adventure books in the library!',
          kenzoId: 'Aku suka membaca buku sains dan petualangan di perpustakaan!',
          npcReplyEn: 'Ms. Clara would be so proud! Reading builds both vocabulary and imagination!',
          npcReplyId: 'Ms. Clara pasti sangat bangga! Membaca membangun kosakata sekaligus imajinasi!',
        },
        {
          id: 'mt_2c',
          kenzoEn: 'I love typing full English sentences without mistakes!',
          kenzoId: 'Aku suka mengetik kalimat Bahasa Inggris lengkap tanpa salah!',
          npcReplyEn: 'True Adventurer skill! Typing full sentences prepares you for Rank Pro!',
          npcReplyId: 'Keahlian Adventurer sejati! Mengetik kalimat lengkap mempersiapkanmu menuju Rank Pro!',
        },
      ],
    },
    {
      topicEn: 'Polite City Help',
      topicId: 'Percakapan Sopan di Kota',
      npcPromptEn: 'Excuse me, Kenzo! If a new visitor gets lost in Metro Smart Town, what would you say?',
      npcPromptId: 'Permisi, Kenzo! Jika pengunjung baru tersesat di Metro Smart Town, apa yang akan kamu katakan?',
      options: [
        {
          id: 'mt_3a',
          kenzoEn: 'Do not worry! Can I help you find Smart School or Town Market?',
          kenzoId: 'Jangan khawatir! Bisa kubantu mencari Smart School atau Town Market?',
          npcReplyEn: 'How kind and clear! You are a real ambassador of Metro Smart Town!',
          npcReplyId: 'Betapa ramah dan jelas! Kamu adalah duta sejati Metro Smart Town!',
        },
        {
          id: 'mt_3b',
          kenzoEn: 'Follow the wooden signpost! School is on the left and Market is on the right.',
          kenzoId: 'Ikuti papan penunjuk kayu! Sekolah ada di kiri dan Pasar ada di kanan.',
          npcReplyEn: 'Super accurate directions! Anyone can navigate Metro Smart Town with your help!',
          npcReplyId: 'Petunjuk yang sangat akurat! Siapa pun bisa berkeliling Metro Smart Town dengan bantuanmu!',
        },
      ],
    },
    {
      topicEn: 'Daily City Routine',
      topicId: 'Rutinitas Harian Kota',
      npcPromptEn: 'You look very organized today, Kenzo! What is your daily routine in Metro Smart Town?',
      npcPromptId: 'Kamu terlihat sangat teratur hari ini, Kenzo! Apa rutinitas harianmu di Metro Smart Town?',
      options: [
        {
          id: 'mt_4a',
          kenzoEn: 'First I study at school, and then I complete missions with Officer Bob!',
          kenzoId: 'Pertama aku belajar di sekolah, lalu menyelesaikan misi bersama Officer Bob!',
          npcReplyEn: 'Great sequence words! Using "First" and "then" makes your English sound natural!',
          npcReplyId: 'Kata urutan yang hebat! Menggunakan "First" dan "then" membuat Bahasa Inggrismu sangat alami!',
        },
        {
          id: 'mt_4b',
          kenzoEn: 'I usually check my World Quests and chat with citizens every afternoon!',
          kenzoId: 'Aku biasanya mengecek World Quests dan mengobrol dengan warga setiap sore!',
          npcReplyEn: 'Fantastic habit! Keeping a daily streak makes learning effortless and fun!',
          npcReplyId: 'Kebiasaan luar biasa! Menjaga streak harian membuat belajar terasa ringan dan seru!',
        },
      ],
    },
  ],

  // PRO (Rank 3): Complex Clauses, Storytelling, Time & Future Innovation (up to Mission 100)
  sky_citadel: [
    {
      topicEn: 'Future Innovation',
      topicId: 'Inovasi Masa Depan',
      npcPromptEn: 'Welcome to Sky Innovation Citadel, Pro Kenzo! If you could invent one futuristic gadget, what would it do?',
      npcPromptId: 'Selamat datang di Sky Innovation Citadel, Pro Kenzo! Jika kamu bisa menciptakan satu alat futuristik, apa fungsinya?',
      options: [
        {
          id: 'sc_1a',
          kenzoEn: 'I would build a translator backpack so everyone in the world can understand each other!',
          kenzoId: 'Aku akan membuat ransel penerjemah agar semua orang di dunia bisa saling memahami!',
          npcReplyEn: 'Inspiring vision, Kenzo! A conditional sentence with "would" and "so" — pure Rank Pro mastery!',
          npcReplyId: 'Visi yang menginspirasi, Kenzo! Kalimat pengandaian dengan "would" dan "so" — penguasaan Rank Pro sejati!',
        },
        {
          id: 'sc_1b',
          kenzoEn: 'I would design solar flying shoes because they are fast and protect our clean sky!',
          kenzoId: 'Aku akan merancang sepatu terbang tenaga surya karena cepat dan menjaga langit tetap bersih!',
          npcReplyEn: 'Brilliant reasoning! Combining imagination with clean energy makes you a true Citadel innovator!',
          npcReplyId: 'Alasan yang brilian! Menggabungkan imajinasi dengan energi bersih menjadikanmu inovator Citadel sejati!',
        },
        {
          id: 'sc_1c',
          kenzoEn: 'I would upgrade Until so he can guide young students across all four worlds!',
          kenzoId: 'Aku akan meningkatkan Until agar ia bisa membimbing pelajar muda di keempat dunia!',
          npcReplyEn: 'Until v4.0 would be thrilled! Helping others learn is the highest honor in Sky Citadel!',
          npcReplyId: 'Until v4.0 pasti sangat senang! Membantu orang lain belajar adalah kehormatan tertinggi di Sky Citadel!',
        },
      ],
    },
    {
      topicEn: 'Adventure Storytelling',
      topicId: 'Cerita Petualangan',
      npcPromptEn: 'You have traveled so far since Spawn Island! What has been your favorite adventure memory so far?',
      npcPromptId: 'Kamu sudah menempuh perjalanan jauh sejak Spawn Island! Apa kenangan petualangan favoritmu sejauh ini?',
      options: [
        {
          id: 'sc_2a',
          kenzoEn: 'Although the Signal Bridge was broken at first, we repaired it by completing our lessons!',
          kenzoId: 'Meskipun Signal Bridge awalnya rusak, kami memperbaikinya dengan menyelesaikan pelajaran!',
          npcReplyEn: 'Incredible storytelling! Using "Although" shows advanced English fluency, Kenzo!',
          npcReplyId: 'Gaya bercerita yang luar biasa! Menggunakan "Although" menunjukkan kefasihan Bahasa Inggris tingkat tinggi, Kenzo!',
        },
        {
          id: 'sc_2b',
          kenzoEn: 'When Until evolved into Cyber Guardian, I felt super proud of our teamwork!',
          kenzoId: 'Ketika Until berevolusi menjadi Cyber Guardian, aku merasa sangat bangga atas kerja sama kami!',
          npcReplyEn: 'What a heroic chapter! Every mission you finished brought you closer to this moment!',
          npcReplyId: 'Babak yang sangat heroik! Setiap misi yang kamu selesaikan membawamu semakin dekat ke momen ini!',
        },
        {
          id: 'sc_2c',
          kenzoEn: 'I have enjoyed meeting every citizen because each conversation taught me new expressions!',
          kenzoId: 'Aku sangat menikmati bertemu setiap warga karena tiap obrolan mengajariku ungkapan baru!',
          npcReplyEn: 'Well spoken, Champion! Real conversations turn vocabulary into lifelong confidence!',
          npcReplyId: 'Diucapkan dengan sangat baik, Juara! Percakapan nyata mengubah kosakata menjadi percaya diri seumur hidup!',
        },
      ],
    },
    {
      topicEn: 'Time & Goal Mastery',
      topicId: 'Waktu & Target Misi 100',
      npcPromptEn: 'Reaching Mission 100 takes focus and balance! How do you manage your study time every day?',
      npcPromptId: 'Mencapai Misi ke-100 butuh fokus dan keseimbangan! Bagaimana kamu mengatur waktu belajarmu setiap hari?',
      options: [
        {
          id: 'sc_3a',
          kenzoEn: 'I complete ten missions steadily every day, and then I take a healthy rest!',
          kenzoId: 'Aku menyelesaikan sepuluh misi dengan tekun setiap hari, lalu beristirahat dengan sehat!',
          npcReplyEn: 'Smart strategy, Pro Kenzo! Consistent daily habits beat rushing every single time!',
          npcReplyId: 'Strategi cerdas, Pro Kenzo! Kebiasaan harian yang konsisten selalu mengalahkan sikap terburu-buru!',
        },
        {
          id: 'sc_3b',
          kenzoEn: 'Whenever a question feels tricky, I listen carefully before speaking my answer aloud!',
          kenzoId: 'Setiap kali soal terasa sulit, aku mendengarkan dengan saksama sebelum mengucapkan jawabanku!',
          npcReplyEn: 'Outstanding discipline! Careful listening is the secret key to mastering spoken English!',
          npcReplyId: 'Disiplin yang mengagumkan! Mendengarkan dengan saksama adalah kunci rahasia menguasai Bahasa Inggris lisan!',
        },
      ],
    },
    {
      topicEn: 'Citadel Leadership',
      topicId: 'Kepemimpinan di Citadel',
      npcPromptEn: 'If a new NOOB explorer arrives on Spawn Island tomorrow, what advice will you share with them?',
      npcPromptId: 'Jika penjelajah NOOB baru tiba di Spawn Island besok, nasihat apa yang akan kamu bagikan kepada mereka?',
      options: [
        {
          id: 'sc_4a',
          kenzoEn: 'Never be afraid of making mistakes, because every mistake helps your English grow stronger!',
          kenzoId: 'Jangan pernah takut membuat kesalahan, karena setiap kesalahan membuat Bahasa Inggrismu makin kuat!',
          npcReplyEn: 'Pure wisdom, Kenzo! That message deserves to be carved on the gates of Sky Citadel!',
          npcReplyId: 'Kebijaksanaan murni, Kenzo! Pesan itu pantas diukir di gerbang Sky Citadel!',
        },
        {
          id: 'sc_4b',
          kenzoEn: 'Explore every building, talk to friendly citizens, and always enjoy your learning journey!',
          kenzoId: 'Jelajahi setiap bangunan, ajak bicara warga yang ramah, dan selalu nikmati perjalanan belajarmu!',
          npcReplyEn: 'Spoken like a true Legend of Si Utuh Pintar! Keep shining all the way to Mission 100!',
          npcReplyId: 'Diucapkan layaknya Legenda sejati Si Utuh Pintar! Terus bersinar hingga Misi ke-100!',
        },
      ],
    },
  ],
};

const REGION_CHAT_BADGES: Record<WorldRegionId, string> = {
  spawn_island: 'Spawn Island · NOOB',
  emerald_river: 'Emerald River · EXPLORER',
  metro_town: 'Metro Town · ADVENTURER',
  sky_citadel: 'Sky Citadel · PRO',
};

function applyPlayerDisplayName(
  conv: RoamingNpcConversation,
  playerDisplayName: string,
): RoamingNpcConversation {
  const cleanName = playerDisplayName.trim() || 'Kenzo';
  if (cleanName === 'Kenzo') return conv;
  const sub = (text: string) => text.replace(/\bKenzo\b/g, cleanName);
  return {
    ...conv,
    npcPromptEn: sub(conv.npcPromptEn),
    npcPromptId: sub(conv.npcPromptId),
    options: conv.options.map((opt) => ({
      ...opt,
      kenzoEn: sub(opt.kenzoEn),
      kenzoId: sub(opt.kenzoId),
      npcReplyEn: sub(opt.npcReplyEn),
      npcReplyId: sub(opt.npcReplyId),
    })),
  };
}

export function getRoamingNpcSession(
  npcId: string,
  talkCountBefore: number,
  currentRegion: WorldRegionId = 'spawn_island',
  rankIndex = 0,
  playerDisplayName = 'Kenzo',
): { profile: RoamingNpcProfile; conversation: RoamingNpcConversation; regionTag: string } {
  const profile = ROAMING_NPC_PROFILES[npcId] ?? ROAMING_NPC_PROFILES.bot_maya;

  // Determine effective conversational tier: match the active region theme,
  // and if player is in Spawn Island at a higher Rank after meeting this NPC before, still keep it fresh!
  const regionTag = REGION_CHAT_BADGES[currentRegion];

  const isZoneSpecialist =
    npcId === 'bot_fisherman' ||
    npcId === 'bot_ranger_kai' ||
    npcId === 'bot_captain_zara' ||
    npcId === 'bot_botanist_lina' ||
    npcId === 'bot_river_tono' ||
    npcId === 'bot_tech_aria' ||
    npcId === 'bot_prof_pixel' ||
    npcId === 'bot_engineer_ken' ||
    npcId === 'bot_stylist_nia' ||
    npcId === 'bot_guard_aurelia' ||
    npcId === 'bot_sage_orion' ||
    npcId === 'bot_archivist_lyra' ||
    npcId === 'bot_herald_atlas' ||
    npcId === 'shopkeeper_luna';

  if (isZoneSpecialist && talkCountBefore < profile.conversations.length) {
    return {
      profile,
      conversation: applyPlayerDisplayName(
        profile.conversations[talkCountBefore],
        playerDisplayName,
      ),
      regionTag,
    };
  }

  if (currentRegion !== 'spawn_island') {
    const regionalPool = REGIONAL_NPC_CONVERSATIONS[currentRegion];
    // Combine an NPC-specific offset so NPCs don't all open with the exact same question!
    const npcSeed =
      npcId === 'bot_maya' || npcId === 'bot_ranger_kai' || npcId === 'bot_tech_aria'
        ? 0
        : npcId === 'bot_rafi' || npcId === 'bot_captain_zara' || npcId === 'bot_prof_pixel'
          ? 1
          : npcId === 'bot_leo' || npcId === 'bot_guard_aurelia'
            ? 2
            : npcId === 'bot_sara' || npcId === 'bot_sage_orion'
              ? 3
              : 1;
    const baseConv = regionalPool[(talkCountBefore + npcSeed) % regionalPool.length];
    // Add subtle robot persona flair when Bot Leo, Cyber Nova, or Prof. Pixel speaks
    const conversation: RoamingNpcConversation =
      profile.voiceProfile === 'robot' && !baseConv.npcPromptEn.startsWith('Beep')
        ? {
            ...baseConv,
            npcPromptEn: `Beep boop! ${baseConv.npcPromptEn}`,
            npcPromptId: `Bip bup! ${baseConv.npcPromptId}`,
          }
        : baseConv;
    return {
      profile,
      conversation: applyPlayerDisplayName(conversation, playerDisplayName),
      regionTag,
    };
  }

  // Spawn Island (NOOB): progressive beginner path (Greeting -> Feelings -> Favorite -> Weather/Activity)
  // If a high-rank player revisits Spawn Island after finishing the starter set, mix in their Rank's regional topics too!
  const list = profile.conversations;
  if (talkCountBefore < list.length) {
    return {
      profile,
      conversation: applyPlayerDisplayName(list[talkCountBefore], playerDisplayName),
      regionTag,
    };
  }
  if (rankIndex >= 1) {
    const higherRegion: Exclude<WorldRegionId, 'spawn_island'> =
      rankIndex >= 3 ? 'sky_citadel' : rankIndex === 2 ? 'metro_town' : 'emerald_river';
    const bonusPool = [...list.slice(Math.min(2, list.length - 1)), ...REGIONAL_NPC_CONVERSATIONS[higherRegion]];
    const conversation = bonusPool[(talkCountBefore - list.length) % bonusPool.length] ?? list[list.length - 1];
    return {
      profile,
      conversation: applyPlayerDisplayName(conversation, playerDisplayName),
      regionTag,
    };
  }

  // Pertemuan lanjutan (NOOB hingga misi ke-100): rotasi topik agar selalu segar
  const rotatingPool = list.slice(Math.min(2, list.length - 1));
  const conversation =
    rotatingPool[(talkCountBefore - list.length) % rotatingPool.length] ?? list[list.length - 1];
  return {
    profile,
    conversation: applyPlayerDisplayName(conversation, playerDisplayName),
    regionTag,
  };
}

/* ==================== FAMILY HOMECOMING CONVERSATIONS (PAPA & MAMA) ==================== */
export const HOME_FAMILY_PROFILES: Record<FamilyMemberId, RoamingNpcProfile> = {
  dad: {
    id: 'home_dad',
    name: 'Papa (Dad)',
    roleLabel: 'Ruang Kerja Kreatif · Suara Pria Hangat',
    voiceProfile: 'adult_male',
    accentColor: '#2563EB',
    conversations: [
      {
        topicEn: 'Welcome Home & Adventure',
        topicId: 'Pulang ke Rumah & Cerita Petualangan',
        npcPromptEn: 'Welcome home, Kenzo! Dad just paused his computer design. How was your adventure outside today?',
        npcPromptId: 'Selamat pulang ke rumah, Kenzo! Papa baru jeda desain di komputer. Bagaimana petualanganmu di luar hari ini?',
        options: [
          {
            id: 'dad_1a',
            kenzoEn: 'It was super fun, Dad! I practiced speaking English with friends!',
            kenzoId: 'Seru sekali, Pa! Aku berlatih berbicara Bahasa Inggris bersama teman-teman!',
            npcReplyEn: 'That makes Dad so proud of you, Kenzo! Practicing English every day builds awesome confidence!',
            npcReplyId: 'Papa bangga sekali padamu, Kenzo! Berlatih Bahasa Inggris setiap hari membangun rasa percaya diri yang hebat!',
          },
          {
            id: 'dad_1b',
            kenzoEn: 'I explored the island and helped Officer Bob with his missions!',
            kenzoId: 'Aku menjelajahi pulau dan membantu Officer Bob menjalankan misinya!',
            npcReplyEn: 'Way to go, champ! Helping others while learning new words is the mark of a true hero!',
            npcReplyId: 'Mantap, jagoan! Membantu orang lain sambil belajar kata baru adalah ciri pahlawan sejati!',
          },
          {
            id: 'dad_1c',
            kenzoEn: 'I visited Smart School and learned lots of new vocabulary!',
            kenzoId: 'Aku mengunjungi Smart School dan belajar banyak kosakata baru!',
            npcReplyEn: 'Fantastic job, Kenzo! Remember you can also click things in our house to learn room vocabulary!',
            npcReplyId: 'Kerja bagus, Kenzo! Ingat kamu juga bisa mengetuk benda di rumah kita untuk belajar kosakata ruangan!',
          },
        ],
      },
      {
        topicEn: "Dad's Creative Computer Work",
        topicId: 'Pekerjaan Kreatif Papa di Komputer',
        npcPromptEn: 'Hey Kenzo, come look at my bright computer screen! I am creating a new 3D design. What do you think about creative work?',
        npcPromptId: 'Hai Kenzo, sini lihat layar komputer Papa yang terang! Papa sedang membuat desain 3D baru. Menurutmu bagaimana pekerjaan kreatif itu?',
        options: [
          {
            id: 'dad_2a',
            kenzoEn: 'Wow, your computer design looks so cool, Dad! Can I learn too?',
            kenzoId: 'Wah, desain komputermu keren sekali, Pa! Boleh aku ikut belajar juga?',
            npcReplyEn: 'Of course, Kenzo! Great designers read English tutorials, draw ideas, and keep trying new things!',
            npcReplyId: 'Tentu saja, Kenzo! Desainer hebat membaca panduan Bahasa Inggris, menggambar ide, dan terus mencoba hal baru!',
          },
          {
            id: 'dad_2b',
            kenzoEn: 'I want to design cool robots like Until on a computer someday!',
            kenzoId: 'Suatu hari aku ingin mendesain robot keren seperti Until di komputer!',
            npcReplyEn: 'What an inspiring dream! With strong English and creativity, you can build amazing robots!',
            npcReplyId: 'Impian yang sangat menginspirasi! Dengan Bahasa Inggris yang kuat dan kreativitas, kamu bisa membuat robot luar biasa!',
          },
          {
            id: 'dad_2c',
            kenzoEn: 'Do not forget to rest your eyes from the screen too, Dad!',
            kenzoId: 'Jangan lupa istirahatkan matamu dari layar komputer juga ya, Pa!',
            npcReplyEn: 'Haha, thank you for reminding me, Kenzo! Taking healthy screen breaks keeps our eyes sharp!',
            npcReplyId: 'Haha, terima kasih sudah mengingatkan Papa, Kenzo! Istirahat dari layar menjaga mata kita tetap sehat!',
          },
        ],
      },
      {
        topicEn: 'Home Garage & Vehicles',
        topicId: 'Garasi Rumah & Kendaraan',
        npcPromptEn: 'Welcome back, Kenzo! Did you check our connected garage next to the living room? Which vehicle do you like best?',
        npcPromptId: 'Selamat datang kembali, Kenzo! Sudah lihat garasi terhubung di sebelah ruang tamu? Kendaraan mana yang paling kamu suka?',
        options: [
          {
            id: 'dad_3a',
            kenzoEn: 'I love our blue Family Car in the garage! Let us go on a trip soon!',
            kenzoId: 'Aku suka Mobil Keluarga biru di garasi! Ayo kita jalan-jalan nanti!',
            npcReplyEn: 'Deal! Once you finish your English missions, our family will go on a fun weekend drive!',
            npcReplyId: 'Setuju! Setelah kamu menuntaskan misi Bahasa Inggrismu, keluarga kita akan jalan-jalan seru akhir pekan!',
          },
          {
            id: 'dad_3b',
            kenzoEn: 'The red Motorcycle looks awesome, and I also saw the Garage Toolbox!',
            kenzoId: 'Sepeda Motor merahnya keren sekali, dan aku juga melihat Kotak Perkakas Garasi!',
            npcReplyEn: 'Good eye, Kenzo! If Officer Bob ever needs a steel Wrench, check right beside our garage toolbox!',
            npcReplyId: 'Jeli sekali, Kenzo! Jika Officer Bob butuh Kunci Inggris, cek tepat di dekat kotak perkakas garasi kita!',
          },
        ],
      },
      {
        topicEn: 'Study Desk & Daily Habits',
        topicId: 'Meja Belajar & Kebiasaan Baik',
        npcPromptEn: 'Great to see you back inside, Kenzo! How do you like studying at your bedroom desk and reading from your bookshelf?',
        npcPromptId: 'Senang melihatmu pulang lagi, Kenzo! Bagaimana rasanya belajar di meja belajarmu dan membaca dari rak bukumu?',
        options: [
          {
            id: 'dad_4a',
            kenzoEn: 'I love reading English story books in my bedroom!',
            kenzoId: 'Aku suka membaca buku cerita Bahasa Inggris di kamar tidurku!',
            npcReplyEn: 'Reading even ten minutes a day makes your vocabulary grow like magic, Kenzo!',
            npcReplyId: 'Membaca bahkan sepuluh menit sehari membuat kosakatamu tumbuh pesat seperti sihir, Kenzo!',
          },
          {
            id: 'dad_4b',
            kenzoEn: 'I practice both at home and outside on the island!',
            kenzoId: 'Aku berlatih baik di rumah maupun di luar pulau!',
            npcReplyEn: 'Balanced learning is the best! Adventure outside and quiet reflection at home make a smart champion!',
            npcReplyId: 'Belajar seimbang adalah yang terbaik! Petualangan di luar dan istirahat tenang di rumah mencetak juara cerdas!',
          },
        ],
      },
      {
        topicEn: 'Big Dreams & Next Rank',
        topicId: 'Cita-Cita & Target Rank Berikutnya',
        npcPromptEn: 'Welcome home again, superstar! Dad is curious: what is your next big goal in your English adventure?',
        npcPromptId: 'Selamat pulang lagi, bintang cilik! Papa penasaran: apa target besar selanjutnya dalam petualangan Bahasa Inggrismu?',
        options: [
          {
            id: 'dad_5a',
            kenzoEn: 'I want to evolve Until and unlock all four islands!',
            kenzoId: 'Aku ingin mengevolusikan Until dan membuka keempat pulau!',
            npcReplyEn: 'Keep up that fearless spirit, Kenzo! Every mission brings you closer to Rank Pro!',
            npcReplyId: 'Pertahankan semangat pantang menyerah itu, Kenzo! Setiap misi membawamu lebih dekat ke Rank Pro!',
          },
          {
            id: 'dad_5b',
            kenzoEn: 'I want to speak English fluently with everyone I meet!',
            kenzoId: 'Aku ingin berbicara Bahasa Inggris dengan lancar bersama semua orang yang kutemui!',
            npcReplyEn: 'That is the coolest superpower of all, Kenzo. Dad believes in you one hundred percent!',
            npcReplyId: 'Itu kekuatan super paling keren di dunia, Kenzo. Papa percaya seratus persen padamu!',
          },
        ],
      },
      {
        topicEn: 'Family Evening Time',
        topicId: 'Waktu Santai Keluarga',
        npcPromptEn: 'Hi Kenzo! Dad is wrapping up his creative laptop project for today. Should we relax with Mom in the living room?',
        npcPromptId: 'Hai Kenzo! Papa sedang membereskan proyek laptop kreatif hari ini. Yuk kita bersantai bersama Mama di ruang tamu?',
        options: [
          {
            id: 'dad_6a',
            kenzoEn: 'Yes, Dad! Let us sit on the comfy sofa and talk together!',
            kenzoId: 'Ya, Pa! Ayo duduk di sofa empuk dan mengobrol bersama!',
            npcReplyEn: 'Sounds wonderful! Nothing beats spending warm family time together in our living room!',
            npcReplyId: 'Kedengarannya luar biasa! Tidak ada yang mengalahkan waktu hangat bersama keluarga di ruang tamu kita!',
          },
          {
            id: 'dad_6b',
            kenzoEn: 'Sure! After resting, I will go on one more mission with Until!',
            kenzoId: 'Siap! Setelah istirahat, aku akan lanjut satu misi lagi bersama Until!',
            npcReplyEn: 'Smart plan, Kenzo! Good rest gives you fresh energy to shine even brighter!',
            npcReplyId: 'Rencana pintar, Kenzo! Istirahat yang cukup memberimu energi segar untuk bersinar lebih terang!',
          },
        ],
      },
    ],
  },
  mom: {
    id: 'home_mom',
    name: 'Mama (Mom)',
    roleLabel: 'Ruang Tamu · Suara Perempuan Hangat',
    voiceProfile: 'female',
    accentColor: '#EC4899',
    conversations: [
      {
        topicEn: 'Warm Homecoming',
        topicId: 'Sambutan Hangat Pulang ke Rumah',
        npcPromptEn: 'Welcome home, sweetheart! Mom was just checking messages on her phone. How was your day at school and around the island, Kenzo?',
        npcPromptId: 'Selamat pulang ke rumah, sayang! Mama baru saja mengecek pesan di HP. Bagaimana harimu di sekolah dan keliling pulau, Kenzo?',
        options: [
          {
            id: 'mom_1a',
            kenzoEn: 'Hi Mom! I had a great day and learned new English sentences!',
            kenzoId: 'Hai Ma! Hariku menyenangkan dan aku belajar kalimat Bahasa Inggris baru!',
            npcReplyEn: 'Oh, I am so happy to hear that, Kenzo! Come rest on our comfy sofa whenever you feel tired!',
            npcReplyId: 'Wah, Mama senang sekali mendengarnya, Kenzo! Istirahatlah di sofa empuk kapan pun kamu lelah ya!',
          },
          {
            id: 'mom_1b',
            kenzoEn: 'I met friendly neighbors and talked in English with them!',
            kenzoId: 'Aku bertemu tetangga yang ramah dan mengobrol dalam Bahasa Inggris dengan mereka!',
            npcReplyEn: 'How polite and brave of you, Kenzo! Speaking kindly in English opens doors to wonderful friendships!',
            npcReplyId: 'Betapa sopan dan beraninya kamu, Kenzo! Berbicara ramah dalam Bahasa Inggris membuka banyak persahabatan indah!',
          },
          {
            id: 'mom_1c',
            kenzoEn: 'I am a little hungry after exploring so far, Mom!',
            kenzoId: 'Aku agak lapar setelah menjelajah jauh sekali, Ma!',
            npcReplyEn: 'Fresh red apples and warm tea are waiting right here on the coffee table for you, dear!',
            npcReplyId: 'Apel merah segar dan teh hangat sudah menunggu di meja tamu untukmu, sayang!',
          },
        ],
      },
      {
        topicEn: 'Healthy Screen Time & Phone',
        topicId: 'Batas Sehat Bermain HP & Media Sosial',
        npcPromptEn: 'Hi Kenzo! Mom is putting her smartphone down now. Remember our rule: how should we use phones and social media wisely?',
        npcPromptId: 'Hai Kenzo! Mama mau meletakkan HP sekarang. Ingat aturan kita: bagaimana cara bijak memakai HP dan media sosial?',
        options: [
          {
            id: 'mom_2a',
            kenzoEn: 'We should limit screen time and balance it with studying and playing outside!',
            kenzoId: 'Kita harus membatasi waktu layar dan menyeimbangkannya dengan belajar serta bermain di luar!',
            npcReplyEn: 'Spot on, Kenzo! Limiting screen time protects your eyes and leaves time for real-world fun!',
            npcReplyId: 'Tepat sekali, Kenzo! Membatasi waktu layar melindungi matamu dan menyisakan waktu untuk keseruan nyata!',
          },
          {
            id: 'mom_2b',
            kenzoEn: 'We should use gadgets for learning English and never scroll too long!',
            kenzoId: 'Kita sebaiknya memakai gawai untuk belajar Bahasa Inggris dan tidak scrolling terlalu lama!',
            npcReplyEn: 'What a wise answer! Using technology to learn instead of endless scrolling makes you truly smart!',
            npcReplyId: 'Jawaban yang sangat bijak! Memakai teknologi untuk belajar alih-alih scrolling terus-menerus membuatmu benar-benar pintar!',
          },
          {
            id: 'mom_2c',
            kenzoEn: 'Let us put phones away and chat face-to-face as a family!',
            kenzoId: 'Ayo simpan HP dan mengobrol langsung bersama keluarga!',
            npcReplyEn: 'Mom loves that idea! Real hugs and family conversations are better than any screen!',
            npcReplyId: 'Mama suka sekali ide itu! Pelukan hangat dan obrolan keluarga jauh lebih indah daripada layar mana pun!',
          },
        ],
      },
      {
        topicEn: 'Tidy Rooms & Home Vocab',
        topicId: 'Kerapian Rumah & Kosakata Ruangan',
        npcPromptEn: 'Welcome back home, Kenzo! Our big house has a front porch, living room, three rooms, and a garage. Which room is your favorite?',
        npcPromptId: 'Selamat pulang lagi, Kenzo! Rumah besar kita punya teras depan, ruang tamu, tiga kamar, dan garasi. Ruangan mana favoritmu?',
        options: [
          {
            id: 'mom_3a',
            kenzoEn: 'I love my bedroom with my study desk, bed, and bookshelf!',
            kenzoId: 'Aku suka kamar tidurku dengan meja belajar, kasur, dan rak bukunya!',
            npcReplyEn: 'Remember to keep your bed tidy and your story books neatly stacked on the bookshelf, dear!',
            npcReplyId: 'Ingat untuk selalu merapikan tempat tidur dan menyusun buku ceritamu rapi di rak buku ya, sayang!',
          },
          {
            id: 'mom_3b',
            kenzoEn: 'I love the cozy living room where you relax on the sofa, Mom!',
            kenzoId: 'Aku suka ruang tamu yang nyaman tempat Mama bersantai di sofa!',
            npcReplyEn: 'Aww, thank you, Kenzo! The warm floor lamp and soft rug make this living room feel so welcoming!',
            npcReplyId: 'Wah, terima kasih, Kenzo! Lampu berdiri hangat dan karpet lembut membuat ruang tamu ini sangat nyaman!',
          },
          {
            id: 'mom_3c',
            kenzoEn: 'I think the front porch with the Welcome Mat and flower pots is so pretty!',
            kenzoId: 'Menurutku teras depan dengan Keset Welcome dan pot bunganya cantik sekali!',
            npcReplyEn: 'Yes! Fresh flowers on the front porch make everyone smile the moment they arrive home!',
            npcReplyId: 'Benar! Bunga segar di teras depan membuat semua orang tersenyum begitu tiba di rumah!',
          },
        ],
      },
      {
        topicEn: 'Checking on Dad in Studio',
        topicId: 'Menyapa Papa di Ruang Kerja',
        npcPromptEn: 'Hey Kenzo! Dad has been working hard on his computer in the Creative Studio. Did you say hello to him today?',
        npcPromptId: 'Hai Kenzo! Papa sedang bekerja tekun di komputer di Ruang Kerja Kreatif. Sudah menyapa Papa hari ini?',
        options: [
          {
            id: 'mom_4a',
            kenzoEn: 'Yes, Mom! Dad showed me his creative work on the computer screen!',
            kenzoId: 'Sudah, Ma! Papa menunjukkan karya kreatifnya di layar komputer!',
            npcReplyEn: 'That is so sweet! Dad always gets extra inspired when you visit his studio and speak English!',
            npcReplyId: 'Manis sekali! Papa selalu makin bersemangat saat kamu mampir ke ruang kerjanya dan berbicara Bahasa Inggris!',
          },
          {
            id: 'mom_4b',
            kenzoEn: 'I am going to Dad’s Creative Studio right now to cheer him on!',
            kenzoId: 'Aku mau ke Ruang Kerja Kreatif Papa sekarang untuk menyemangatinya!',
            npcReplyEn: 'Wonderful! Tell Dad that Mom says it is almost time for a warm family tea break!',
            npcReplyId: 'Hebat! Bilang ke Papa bahwa Mama bilang sebentar lagi waktunya istirahat minum teh keluarga!',
          },
        ],
      },
      {
        topicEn: 'Healthy Rest & Sleep',
        topicId: 'Istirahat & Tidur Sehat',
        npcPromptEn: 'Welcome home again, Kenzo! You have been exploring so energetically. Why is good sleep important for a smart learner?',
        npcPromptId: 'Selamat pulang lagi, Kenzo! Kamu menjelajah dengan penuh semangat. Kenapa tidur cukup penting bagi pelajar yang pintar?',
        options: [
          {
            id: 'mom_5a',
            kenzoEn: 'Good sleep helps my brain remember all the English words I learned!',
            kenzoId: 'Tidur yang cukup membantu otakku mengingat semua kata Bahasa Inggris yang kupelajari!',
            npcReplyEn: 'Exactly right, Kenzo! While you sleep peacefully in your bed, your brain grows even stronger!',
            npcReplyId: 'Tepat sekali, Kenzo! Saat kamu tidur nyenyak di kasurmu, otakmu tumbuh makin kuat!',
          },
          {
            id: 'mom_5b',
            kenzoEn: 'Resting well gives me energy to finish ten daily missions tomorrow!',
            kenzoId: 'Istirahat dengan baik memberiku energi untuk menyelesaikan sepuluh misi harian besok!',
            npcReplyEn: 'You have such a smart routine, Kenzo! Mom is cheering for your daily streak!',
            npcReplyId: 'Kamu punya rutinitas yang sangat pintar, Kenzo! Mama mendukung streak harianmu!',
          },
        ],
      },
      {
        topicEn: 'Family Weekend Plan',
        topicId: 'Rencana Akhir Pekan Keluarga',
        npcPromptEn: 'Home sweet home, Kenzo! This weekend, Mom and Dad want to celebrate your English progress. What should we do together?',
        npcPromptId: 'Rumah tercinta, Kenzo! Akhir pekan ini Mama dan Papa ingin merayakan kemajuan Bahasa Inggrismu. Apa yang seru kita lakukan bersama?',
        options: [
          {
            id: 'mom_6a',
            kenzoEn: 'Let us take the Family Car from our garage and have a sunny picnic!',
            kenzoId: 'Ayo naik Mobil Keluarga dari garasi kita dan piknik yang cerah!',
            npcReplyEn: 'Oh, a family picnic sounds amazing! Mom will pack fresh apples and healthy snacks!',
            npcReplyId: 'Wah, piknik keluarga kedengarannya seru sekali! Mama akan menyiapkan apel segar dan camilan sehat!',
          },
          {
            id: 'mom_6b',
            kenzoEn: 'Let us watch an English movie together on our living room television!',
            kenzoId: 'Ayo menonton film Bahasa Inggris bersama di televisi ruang tamu kita!',
            npcReplyEn: 'Movie night on the comfy sofa with the whole family! That will be fun and educational!',
            npcReplyId: 'Malam nonton bersama di sofa empuk sekeluarga! Pasti seru sekaligus mendidik!',
          },
        ],
      },
    ],
  },
};

export function getHomeFamilySession(
  memberId: FamilyMemberId,
  homeVisitCount: number,
  talkCountBefore: number,
  currentRegion: WorldRegionId = 'spawn_island',
  playerDisplayName = 'Explorer',
): { profile: RoamingNpcProfile; conversation: RoamingNpcConversation; regionTag: string } {
  const profile = HOME_FAMILY_PROFILES[memberId];
  const visitIdx = Math.max(0, homeVisitCount - 1);
  // Shift topic automatically every time the player comes home (homeVisitCount) AND when talking multiple times
  const scenarioIdx = (visitIdx + talkCountBefore) % profile.conversations.length;
  const baseConv = profile.conversations[scenarioIdx] ?? profile.conversations[0];
  const regionTag = `Visit #${Math.max(1, homeVisitCount)} · ${REGION_CHAT_BADGES[currentRegion]}`;

  return {
    profile,
    conversation: applyPlayerDisplayName(baseConv, playerDisplayName),
    regionTag,
  };
}



