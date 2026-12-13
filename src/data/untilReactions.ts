import { CARRY_ITEMS, VEHICLES } from './world';
import { getRegionById } from './regions';
import { CarryItemId, VehicleId, WorldRegionId, ZoneId } from '../types/game';

const ITEM_EMOJIS: Record<CarryItemId, string> = {
  apple: '🍎',
  golden_key: '🔑',
  wrench: '🔧',
  blue_book: '📘',
  watering_can: '🚿',
  medicine: '💊',
};

const VEHICLE_EMOJIS: Record<VehicleId, string> = {
  bicycle: '🚲',
  boat: '⛵',
  scooter: '🛴',
};

export interface UntilTouchReaction {
  en: string;
  id: string;
  tag: string;
  emoji: string;
}

interface UntilReactionContext {
  touchCount: number;
  displayName: string;
  zone: ZoneId;
  region: WorldRegionId;
  heldItem: CarryItemId | null;
  ridingVehicle: VehicleId | null;
  lastKey?: string;
}

/**
 * Generates varied, joyful, educational & context-aware reactions every time
 * a player taps/clicks Until's 3D body. Guarantees consecutive taps NEVER repeat.
 */
export function getUntilTouchReaction(
  ctx: UntilReactionContext,
): { reaction: UntilTouchReaction; key: string } {
  const name = ctx.displayName.trim() || 'Explorer';
  const regionName = getRegionById(ctx.region)?.name ?? 'Spawn Island';

  const pool: Array<{ key: string; reaction: UntilTouchReaction }> = [
    // 1. Playful Greetings
    {
      key: 'greet_partner',
      reaction: {
        en: `Meow-beep! Ready to learn, partner ${name}?`,
        id: `Meow-bip! Siap belajar bareng, partner ${name}?`,
        tag: 'Sapaan Until',
        emoji: '🤖',
      },
    },
    {
      key: 'greet_tickle',
      reaction: {
        en: `Hehe! Bzz-purr! That tickles my turbo circuits, ${name}!`,
        id: `Hehe! Bzz-purr! Itu bikin sirkuit turboku geli, ${name}!`,
        tag: 'Sapaan Ceria',
        emoji: '😸',
      },
    },
    {
      key: 'greet_highfive',
      reaction: {
        en: `Beep-boop! High-paw, ${name}! Let us speak awesome English today!`,
        id: `Bip-bop! Tos cakar, ${name}! Yuk ngobrol bahasa Inggris keren hari ini!`,
        tag: 'Semangat',
        emoji: '🐾',
      },
    },

    // 2. Short Fun English Vocabulary Facts
    {
      key: 'fact_cat_nap',
      reaction: {
        en: `Fun English fact! A short sleep is called a "catnap" — meow!`,
        id: `Fakta kosakata! Tidur siang sebentar dalam bahasa Inggris disebut "catnap"!`,
        tag: 'Fakta Kosakata',
        emoji: '💡',
      },
    },
    {
      key: 'fact_butterfly',
      reaction: {
        en: `Word trivia! "Butterfly" mixes "butter" and "fly" — cool, right?`,
        id: `Info kata seru! "Butterfly" (kupu-kupu) gabungan kata "butter" dan "fly"!`,
        tag: 'Fakta Kosakata',
        emoji: '🦋',
      },
    },
    {
      key: 'fact_awesome',
      reaction: {
        en: `English tip! You can say "awesome" or "brilliant" instead of just "good"!`,
        id: `Tips Inggris! Kamu bisa bilang "awesome" atau "brilliant" selain "good"!`,
        tag: 'Tips Inggris',
        emoji: '✨',
      },
    },
    {
      key: 'fact_thank_you',
      reaction: {
        en: `Polite power! Saying "Thank you very much" always makes friends smile!`,
        id: `Kata sopan! Mengucapkan "Thank you very much" selalu bikin teman tersenyum!`,
        tag: 'Fakta Kosakata',
        emoji: '🌟',
      },
    },
    {
      key: 'fact_rainbow',
      reaction: {
        en: `Beep-fact! "Rainbow" means rain plus bow — a colorful arc in the sky!`,
        id: `Fakta seru! "Rainbow" (pelangi) artinya lengkungan warna-warni setelah hujan!`,
        tag: 'Fakta Kosakata',
        emoji: '🌈',
      },
    },

    // 3. Light English Word Riddles
    {
      key: 'riddle_clock',
      reaction: {
        en: `Mini riddle! What has hands and a face, but cannot clap? A clock!`,
        id: `Tebakan ringan! Apa yang punya tangan dan wajah tapi tak bisa tepuk tangan? Clock (jam)!`,
        tag: 'Tebakan Kata',
        emoji: '⏰',
      },
    },
    {
      key: 'riddle_book',
      reaction: {
        en: `Quick riddle! I have many pages and stories inside. What am I? A book!`,
        id: `Tebakan singkat! Aku punya banyak halaman dan cerita di dalamnya. Aku adalah Book (buku)!`,
        tag: 'Tebakan Kata',
        emoji: '📘',
      },
    },
    {
      key: 'riddle_sun',
      reaction: {
        en: `Word puzzle! I shine bright yellow every morning in the sky. I am the Sun!`,
        id: `Teka-teki kata! Aku bersinar kuning cerah setiap pagi di langit. Aku adalah Sun (matahari)!`,
        tag: 'Tebakan Kata',
        emoji: '☀️',
      },
    },

    // 4. Encouraging Cheers
    {
      key: 'cheer_brave',
      reaction: {
        en: `You are doing amazing, ${name}! Every new English word makes you stronger!`,
        id: `Kamu hebat sekali, ${name}! Setiap kata bahasa Inggris baru bikin kamu makin pintar!`,
        tag: 'Dukungan Until',
        emoji: '🏆',
      },
    },
    {
      key: 'cheer_mission',
      reaction: {
        en: `Purr-power activated! Let us visit Officer Bob and clear the next mission!`,
        id: `Tenaga purr aktif! Yuk temui Officer Bob dan selesaikan misi berikutnya!`,
        tag: 'Semangat Misi',
        emoji: '⚡',
      },
    },
  ];

  // 5. Dynamic Context-Aware Reactions (zone, region, held item, or vehicle)
  if (ctx.heldItem && CARRY_ITEMS[ctx.heldItem]) {
    const item = CARRY_ITEMS[ctx.heldItem];
    pool.push({
      key: `ctx_held_${ctx.heldItem}`,
      reaction: {
        en: `Ooh, shiny sensors! You are holding ${item.nameEn}, ${name}! Great English word!`,
        id: `Wah, sensor berkilau! Kamu sedang memegang ${item.nameEn} (${item.nameId}), ${name}!`,
        tag: 'Benda Dipegang',
        emoji: ITEM_EMOJIS[ctx.heldItem] ?? '✨',
      },
    });
  }

  if (ctx.ridingVehicle && VEHICLES[ctx.ridingVehicle]) {
    const veh = VEHICLES[ctx.ridingVehicle];
    pool.push({
      key: `ctx_veh_${ctx.ridingVehicle}`,
      reaction: {
        en: `Zoom-meow! Riding a ${veh.nameEn} looks super fun, ${name}! Wait for me!`,
        id: `Wuss-meow! Naik ${veh.nameEn} (${veh.nameId}) seru banget, ${name}! Tunggu aku!`,
        tag: 'Kendaraan',
        emoji: VEHICLE_EMOJIS[ctx.ridingVehicle] ?? '🚀',
      },
    });
  }

  if (ctx.zone === 'house') {
    pool.push({
      key: 'ctx_zone_house',
      reaction: {
        en: `Cozy home, ${name}! Say "Living room", "Bedroom", and "Garage" in English!`,
        id: `Rumah yang nyaman, ${name}! Coba ucapkan "Living room", "Bedroom", dan "Garage"!`,
        tag: 'Di Dalam Rumah',
        emoji: '🏡',
      },
    });
  } else if (ctx.zone === 'school') {
    pool.push({
      key: 'ctx_zone_school',
      reaction: {
        en: `Beep! Smart School time! Can you spot the "Blackboard" and "Globe"?`,
        id: `Bip! Waktunya di Smart School! Bisa temukan "Blackboard" dan "Globe"?`,
        tag: 'Smart School',
        emoji: '🏫',
      },
    });
  } else if (ctx.zone === 'market') {
    pool.push({
      key: 'ctx_zone_market',
      reaction: {
        en: `Yum-beep! Town Market smells fresh! Let us practice "Apple", "Bread", and "Milk"!`,
        id: `Yum-bip! Town Market harum sekali! Yuk latih kata "Apple", "Bread", dan "Milk"!`,
        tag: 'Town Market',
        emoji: '🛒',
      },
    });
  } else {
    pool.push({
      key: `ctx_region_${ctx.region}`,
      reaction: {
        en: `Meow-radar! Exploring ${regionName} with ${name} is my favorite adventure!`,
        id: `Radar-meow! Menjelajahi ${regionName} bersama ${name} adalah petualangan favoritku!`,
        tag: regionName,
        emoji: '🗺️',
      },
    });
  }

  // Filter out the immediately preceding reaction so consecutive taps NEVER repeat
  const candidates = ctx.lastKey ? pool.filter((entry) => entry.key !== ctx.lastKey) : pool;
  const list = candidates.length > 0 ? candidates : pool;

  // On very first tap ever (touchCount === 1), lead with the signature greeting!
  if (ctx.touchCount === 1 && !ctx.lastKey) {
    return pool[0];
  }

  // Every 3rd tap, prioritize a context-aware reaction if available & not repeated
  if (ctx.touchCount % 3 === 0) {
    const contextEntries = list.filter((entry) => entry.key.startsWith('ctx_'));
    if (contextEntries.length > 0) {
      const idx = Math.floor(ctx.touchCount / 3) % contextEntries.length;
      return contextEntries[idx];
    }
  }

  // Deterministic-feeling yet lively rotation across the full pool
  const index = (ctx.touchCount * 5 + Math.floor(Math.random() * 3)) % list.length;
  return list[index];
}
