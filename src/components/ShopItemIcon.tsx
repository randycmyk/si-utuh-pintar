import React from 'react';
import { ShopItemId } from '../types/game';

interface ShopItemIconProps {
  id: ShopItemId;
  className?: string;
}

/**
 * Custom color-accurate SVG icons synchronized 1:1 with Kenzo's 3D avatar models.
 */
export const ShopItemIcon: React.FC<ShopItemIconProps> = ({ id, className = 'h-12 w-12' }) => {
  switch (id) {
    /* ==================== WAJAH / KEPALA (CLASSIC ROBLOX ROUNDED HEADS) ==================== */
    case 'face_chibi':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="6" width="32" height="36" rx="11" fill="#FFCC99" stroke="#D97706" strokeWidth="2" />
          <ellipse cx="17" cy="23" rx="3.8" ry="4.8" fill="#0F172A" />
          <ellipse cx="31" cy="23" rx="3.8" ry="4.8" fill="#0F172A" />
          <circle cx="17" cy="25" r="2" fill="#38BDF8" />
          <circle cx="31" cy="25" r="2" fill="#38BDF8" />
          <circle cx="15.6" cy="21.2" r="1.4" fill="#FFFFFF" />
          <circle cx="29.6" cy="21.2" r="1.4" fill="#FFFFFF" />
          <ellipse cx="12.2" cy="28.5" rx="3" ry="1.8" fill="#F472B6" opacity="0.65" />
          <ellipse cx="35.8" cy="28.5" rx="3" ry="1.8" fill="#F472B6" opacity="0.65" />
          <path d="M20 31 Q22 33.8 24 31 Q26 33.8 28 31" fill="none" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'face_goofy':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="6" width="32" height="36" rx="11" fill="#FFCC99" stroke="#D97706" strokeWidth="2" />
          <circle cx="17" cy="21" r="4.6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="18.4" cy="21.8" r="2" fill="#0F172A" />
          <circle cx="31" cy="21.8" r="3.6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="29.8" cy="21" r="1.7" fill="#0F172A" />
          <path d="M15 29.5 A9 7.5 0 0 0 33 29.5 Z" fill="#7F1D1D" />
          <rect x="19.5" y="29.5" width="4.2" height="3.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.9" />
          <rect x="24.3" y="29.5" width="4.2" height="3.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.9" />
          <ellipse cx="28.5" cy="36" rx="3.2" ry="3.5" fill="#FB7185" stroke="#9F1239" strokeWidth="1.1" />
        </svg>
      );

    case 'face_handsome':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="6" width="32" height="36" rx="11" fill="#FDBA74" stroke="#B45309" strokeWidth="2" />
          <path d="M13 18.5 L21 20" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M35 18.5 L27 20" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="13.5" y="22" width="7.2" height="3.6" rx="1.6" fill="#FFFFFF" />
          <rect x="27.3" y="22" width="7.2" height="3.6" rx="1.6" fill="#FFFFFF" />
          <circle cx="17.1" cy="23.8" r="1.8" fill="#1D4ED8" />
          <circle cx="30.9" cy="23.8" r="1.8" fill="#1D4ED8" />
          <path d="M18.5 33 Q24.5 35.5 30.5 31.5" fill="none" stroke="#7C2D12" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'face_pretty':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="6" width="32" height="36" rx="11" fill="#FFE0BD" stroke="#F472B6" strokeWidth="2" />
          <ellipse cx="17" cy="23" rx="3.6" ry="4.4" fill="#1E1B4B" />
          <ellipse cx="31" cy="23" rx="3.6" ry="4.4" fill="#1E1B4B" />
          <ellipse cx="17" cy="23.8" rx="2.4" ry="3" fill="#EC4899" />
          <ellipse cx="31" cy="23.8" rx="2.4" ry="3" fill="#EC4899" />
          <circle cx="15.8" cy="21.4" r="1.3" fill="#FFFFFF" />
          <circle cx="29.8" cy="21.4" r="1.3" fill="#FFFFFF" />
          <path d="M13.5 20 L10.8 18.2 M34.5 20 L37.2 18.2" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="12.5" cy="28.8" rx="2.8" ry="1.6" fill="#F472B6" opacity="0.55" />
          <ellipse cx="35.5" cy="28.8" rx="2.8" ry="1.6" fill="#F472B6" opacity="0.55" />
          <path d="M19.5 32 A4.5 3.4 0 0 0 28.5 32 Z" fill="#F43F5E" />
        </svg>
      );

    case 'face_horror':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="6" width="32" height="36" rx="11" fill="#FFCC99" stroke="#1E3A8A" strokeWidth="2" />
          {/* Ninja headband */}
          <rect x="8" y="11" width="32" height="7" fill="#1D4ED8" />
          <rect x="18" y="12.2" width="12" height="4.6" rx="1.2" fill="#CBD5E1" stroke="#475569" strokeWidth="0.9" />
          {/* Focused glowing hero ninja eyes */}
          <path d="M13 21.5 L21 22.8" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M35 21.5 L27 22.8" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="13.5" y="23.5" width="7.5" height="3.8" rx="1.6" fill="#0F172A" />
          <rect x="27" y="23.5" width="7.5" height="3.8" rx="1.6" fill="#0F172A" />
          <circle cx="17.2" cy="25.4" r="1.6" fill="#38BDF8" />
          <circle cx="30.8" cy="25.4" r="1.6" fill="#38BDF8" />
          {/* Cool lower ninja cloth mask */}
          <path d="M8 29 Q24 26.5 40 29 L40 34 Q40 42 32 42 L16 42 Q8 42 8 34 Z" fill="#1E293B" />
          <path d="M15 35 L33 35" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        </svg>
      );

    /* ==================== BENTUK TUBUH (BODY PROPORTIONS) ==================== */
    case 'body_standard':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="12" r="6" fill="#FFCC99" stroke="#B45309" strokeWidth="1.6" />
          <rect x="17" y="19" width="14" height="14" rx="2.5" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.6" />
          <rect x="11.5" y="19.5" width="4.5" height="12" rx="2" fill="#1D4ED8" />
          <rect x="32" y="19.5" width="4.5" height="12" rx="2" fill="#1D4ED8" />
          <rect x="17.5" y="33" width="5.5" height="10" rx="1.5" fill="#1E293B" />
          <rect x="25" y="33" width="5.5" height="10" rx="1.5" fill="#1E293B" />
        </svg>
      );

    case 'body_mini':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="19" r="8" fill="#FFCC99" stroke="#B45309" strokeWidth="1.6" />
          <rect x="17.5" y="27.5" width="13" height="9.5" rx="2.5" fill="#10B981" stroke="#047857" strokeWidth="1.6" />
          <rect x="13" y="28" width="4" height="8" rx="1.5" fill="#34D399" />
          <rect x="31" y="28" width="4" height="8" rx="1.5" fill="#34D399" />
          <rect x="18" y="37" width="5" height="6" rx="1.5" fill="#1E293B" />
          <rect x="25" y="37" width="5" height="6" rx="1.5" fill="#1E293B" />
        </svg>
      );

    case 'body_slim':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="9.5" r="5" fill="#FFCC99" stroke="#B45309" strokeWidth="1.5" />
          <rect x="19" y="15.5" width="10" height="15" rx="2" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.5" />
          <rect x="15" y="16" width="3.2" height="14" rx="1.5" fill="#38BDF8" />
          <rect x="29.8" y="16" width="3.2" height="14" rx="1.5" fill="#38BDF8" />
          <rect x="19.5" y="30.5" width="3.8" height="14" rx="1.4" fill="#1E293B" />
          <rect x="24.7" y="30.5" width="3.8" height="14" rx="1.4" fill="#1E293B" />
        </svg>
      );

    case 'body_chubby':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="12" r="6.5" fill="#FFCC99" stroke="#B45309" strokeWidth="1.6" />
          <ellipse cx="24" cy="27.5" rx="12" ry="9.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.8" />
          <rect x="8.5" y="22" width="5" height="10" rx="2.5" fill="#FB923C" />
          <rect x="34.5" y="22" width="5" height="10" rx="2.5" fill="#FB923C" />
          <rect x="16.5" y="35.5" width="6.5" height="8" rx="2" fill="#1E293B" />
          <rect x="25" y="35.5" width="6.5" height="8" rx="2" fill="#1E293B" />
        </svg>
      );

    case 'body_giant':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="8.5" r="5.5" fill="#FFCC99" stroke="#B45309" strokeWidth="1.6" />
          <path d="M11 15 H37 L34 31 H14 Z" fill="#1D4ED8" stroke="#FACC15" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="11.5" cy="17" r="3.5" fill="#FACC15" />
          <circle cx="36.5" cy="17" r="3.5" fill="#FACC15" />
          <rect x="7.5" y="18" width="5.5" height="14" rx="2" fill="#2563EB" />
          <rect x="35" y="18" width="5.5" height="14" rx="2" fill="#2563EB" />
          <rect x="15" y="31" width="7.5" height="14" rx="2" fill="#1E293B" />
          <rect x="25.5" y="31" width="7.5" height="14" rx="2" fill="#1E293B" />
        </svg>
      );

    /* ==================== GAYA RAMBUT 3D (HAIRSTYLES) ==================== */
    case 'hair_spiky':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M8 28 L10 15 L16 20 L20 7 L25 18 L31 8 L33 19 L40 14 L40 28 Q24 23 8 28 Z"
            fill="#3E2723"
            stroke="#1C1917"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M12 28 Q24 38 36 28" fill="#FFCC99" opacity="0.35" />
        </svg>
      );

    case 'hair_ponytail':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M10 24 A12 12 0 0 1 32 20 L31 27 Q21 24 10 24 Z" fill="#78350F" stroke="#451A03" strokeWidth="1.8" />
          <circle cx="33" cy="21" r="3.2" fill="#FACC15" stroke="#B45309" strokeWidth="1.4" />
          <path
            d="M35 21 C42 23 43 34 36 42 C33 36 33 28 34 22 Z"
            fill="#78350F"
            stroke="#451A03"
            strokeWidth="1.8"
          />
        </svg>
      );

    case 'hair_afro':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="22" r="14" fill="#27272A" />
          <circle cx="14" cy="18" r="7" fill="#27272A" />
          <circle cx="34" cy="18" r="7" fill="#27272A" />
          <circle cx="17" cy="11" r="6.5" fill="#27272A" />
          <circle cx="31" cy="11" r="6.5" fill="#27272A" />
          <circle cx="24" cy="9" r="6.5" fill="#27272A" />
          <circle cx="12" cy="26" r="5.5" fill="#27272A" />
          <circle cx="36" cy="26" r="5.5" fill="#27272A" />
          <circle cx="24" cy="31" r="9" fill="#FFCC99" stroke="#B45309" strokeWidth="1.5" />
        </svg>
      );

    case 'hair_twintails':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M14 23 A10 10 0 0 1 34 23 Z" fill="#EC4899" stroke="#9D174D" strokeWidth="1.8" />
          <path d="M13 21 C6 24 6 36 11 41 C13 36 14 29 14 23 Z" fill="#EC4899" stroke="#9D174D" strokeWidth="1.6" />
          <path d="M35 21 C42 24 42 36 37 41 C35 36 34 29 34 23 Z" fill="#EC4899" stroke="#9D174D" strokeWidth="1.6" />
          <rect x="11" y="19" width="5" height="4" rx="1" fill="#38BDF8" />
          <rect x="32" y="19" width="5" height="4" rx="1" fill="#38BDF8" />
        </svg>
      );

    case 'hair_cyber_neon':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="neonHairGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="52%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          <path
            d="M7 29 L10 14 L16 19 L21 6 L26 17 L33 8 L35 19 L42 15 L40 29 Q24 22 7 29 Z"
            fill="url(#neonHairGrad)"
            stroke="#E0F2FE"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="10" r="1.8" fill="#22D3EE" />
          <circle cx="38" cy="10" r="1.8" fill="#F472B6" />
        </svg>
      );

    /* ==================== TOPI (HATS) ==================== */
    case 'cap':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="16" width="28" height="14" rx="4" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
          <rect x="8" y="26" width="35" height="6" rx="2.5" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.5" />
          <rect x="17" y="19" width="10" height="6" rx="1.5" fill="#FACC15" />
          <rect x="11" y="18" width="4" height="3" rx="1" fill="#FCA5A5" opacity="0.7" />
        </svg>
      );

    case 'hat_propeller':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M10 31 A14 13 0 0 1 24 18 V31 Z" fill="#EF4444" />
          <path d="M24 18 A14 13 0 0 1 38 31 H24 Z" fill="#3B82F6" />
          <path d="M17 20 A14 13 0 0 1 31 20 L24 31 Z" fill="#FACC15" />
          <rect x="8" y="30" width="32" height="5" rx="2.5" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.5" />
          <rect x="22.5" y="11" width="3" height="8" fill="#E2E8F0" />
          <ellipse cx="24" cy="11" rx="13" ry="3" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.4" />
          <circle cx="24" cy="11" r="2.8" fill="#FACC15" />
        </svg>
      );

    case 'hat_ranger':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 26 L16 12 H32 L36 26 Z" fill="#10B981" stroke="#065F46" strokeWidth="2" strokeLinejoin="round" />
          <rect x="13.5" y="21" width="21" height="5" fill="#F59E0B" />
          <rect x="21" y="21" width="6" height="5" rx="1" fill="#FEF08A" />
          <rect x="4" y="26" width="40" height="6" rx="3" fill="#047857" stroke="#064E3B" strokeWidth="1.8" />
        </svg>
      );

    case 'hat_crown':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M8 34 L10 15 L18 22 L24 11 L30 22 L38 15 L40 34 Z"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="9" y="29" width="30" height="6" rx="2" fill="#D97706" />
          <circle cx="24" cy="24" r="3.2" fill="#EF4444" stroke="#FEE2E2" strokeWidth="1" />
          <circle cx="15" cy="26" r="2" fill="#38BDF8" />
          <circle cx="33" cy="26" r="2" fill="#38BDF8" />
        </svg>
      );

    case 'vfx_sparkle_crown':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M8 37 L10 18 L18 25 L24 14 L30 25 L38 18 L40 37 Z"
            fill="#FDE047"
            stroke="#D97706"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="9" y="32" width="30" height="5.5" rx="2" fill="#F59E0B" />
          <circle cx="24" cy="27" r="3" fill="#38BDF8" />
          {/* Floating Sparkle Stars */}
          <path d="M12 7 L13.2 10 L16 11 L13.2 12 L12 15 L10.8 12 L8 11 L10.8 10 Z" fill="#FEF08A" />
          <path d="M36 6 L37 9 L40 10 L37 11 L36 14 L35 11 L32 10 L35 9 Z" fill="#7DD3FC" />
          <circle cx="24" cy="7" r="2" fill="#FEF08A" />
        </svg>
      );

    /* ==================== BAJU (5 SHIRTS) ==================== */
    case 'outfit_classic':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M14 10 H34 L41 18 L36 23 L33 20 V38 H15 V20 L12 23 L7 18 Z"
            fill="#2563EB"
            stroke="#1E3A8A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="19" y="10" width="10" height="4" rx="1.5" fill="#1D4ED8" />
          <text
            x="24"
            y="29"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="14"
            fontWeight="900"
            fontFamily="sans-serif"
          >
            K
          </text>
        </svg>
      );

    case 'outfit_hoodie':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M14 10 H34 L42 19 L37 25 L34 21 V38 H14 V21 L11 25 L6 19 Z"
            fill="#DC2626"
            stroke="#991B1B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M18 10 Q24 17 30 10" fill="#991B1B" />
          <rect x="20.5" y="14" width="2" height="10" rx="1" fill="#F8FAFC" />
          <rect x="25.5" y="14" width="2" height="10" rx="1" fill="#F8FAFC" />
          <path d="M17 27 H31 L33 35 H15 Z" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.2" />
        </svg>
      );

    case 'outfit_scout':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M14 10 H34 L41 18 L36 23 L33 20 V38 H15 V20 L12 23 L7 18 Z"
            fill="#3F6212"
            stroke="#1A2E05"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="23" y="12" width="2" height="25" fill="#FACC15" />
          <rect x="17" y="17" width="5" height="4.5" rx="1" fill="#CA8A04" />
          <rect x="26" y="17" width="5" height="4.5" rx="1" fill="#CA8A04" />
          <rect x="17" y="25" width="5.5" height="5" rx="1" fill="#A16207" />
          <rect x="25.5" y="25" width="5.5" height="5" rx="1" fill="#A16207" />
          <rect x="15" y="33" width="18" height="3.2" fill="#78350F" />
          <rect x="21.5" y="32.8" width="5" height="3.6" rx="0.8" fill="#FACC15" />
        </svg>
      );

    case 'outfit_cyber':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M12 10 H36 L42 19 L36 24 L34 22 V38 H14 V22 L12 24 L6 19 Z"
            fill="#0F172A"
            stroke="#22D3EE"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M14 17 L20 22 M34 17 L28 22 M14 31 L20 26 M34 31 L28 26" stroke="#22D3EE" strokeWidth="1.6" />
          <polygon points="24,16 30,24 24,32 18,24" fill="#22D3EE" stroke="#E0F2FE" strokeWidth="1.2" />
          <rect x="16" y="34" width="16" height="2.4" rx="1" fill="#38BDF8" />
        </svg>
      );

    case 'outfit_champion':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M12 10 H36 L42 19 L37 24 L34 21 V38 H14 V21 L11 24 L6 19 Z"
            fill="#F59E0B"
            stroke="#92400E"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points="19,10 29,10 24,22" fill="#F8FAFC" />
          <polygon points="23,10 25,10 25,19 24,21 23,19" fill="#DC2626" />
          <polygon
            points="24,22 25.8,26.2 30.2,26.5 26.8,29.3 27.9,33.6 24,31.2 20.1,33.6 21.2,29.3 17.8,26.5 22.2,26.2"
            fill="#FEF08A"
            stroke="#92400E"
            strokeWidth="1.1"
          />
        </svg>
      );

    /* ==================== CELANA (4 PANTS) ==================== */
    case 'pants_navy':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M13 8 H35 V40 H26 V22 H22 V40 H13 Z"
            fill="#1E293B"
            stroke="#0F172A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="13" y="8" width="22" height="5" fill="#334155" />
          <rect x="22" y="9" width="4" height="3" rx="0.8" fill="#94A3B8" />
        </svg>
      );

    case 'pants_cargo':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M12 10 H36 V30 H26 V22 H22 V30 H12 Z"
            fill="#A16207"
            stroke="#713F12"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="10" y="18" width="5" height="8" rx="1.2" fill="#854D0E" stroke="#CA8A04" strokeWidth="1" />
          <rect x="33" y="18" width="5" height="8" rx="1.2" fill="#854D0E" stroke="#CA8A04" strokeWidth="1" />
          <rect x="14.5" y="30" width="6.5" height="9" rx="1.5" fill="#FFCC99" />
          <rect x="27" y="30" width="6.5" height="9" rx="1.5" fill="#FFCC99" />
        </svg>
      );

    case 'pants_denim':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M13 8 H35 V40 H26 V22 H22 V40 H13 Z"
            fill="#1D4ED8"
            stroke="#1E3A8A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="13" y="35" width="9" height="5" fill="#60A5FA" stroke="#1E3A8A" strokeWidth="1.2" />
          <rect x="26" y="35" width="9" height="5" fill="#60A5FA" stroke="#1E3A8A" strokeWidth="1.2" />
          <path d="M15 11 H20 M28 11 H33" stroke="#FACC15" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'pants_cyber':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M13 8 H35 V40 H26 V22 H22 V40 H13 Z"
            fill="#0F172A"
            stroke="#334155"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="14" y="10" width="2.4" height="28" rx="1" fill="#22D3EE" />
          <rect x="31.6" y="10" width="2.4" height="28" rx="1" fill="#22D3EE" />
          <rect x="15" y="23" width="6" height="3.2" rx="1" fill="#475569" />
          <rect x="27" y="23" width="6" height="3.2" rx="1" fill="#475569" />
        </svg>
      );

    /* ==================== SEPATU (4 SHOES) ==================== */
    case 'shoes_classic':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M10 19 H22 L28 25 H38 C40 25 41 27 41 29 V33 H9 V20 C9 19.4 9.4 19 10 19 Z"
            fill="#EF4444"
            stroke="#991B1B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="9" y="31" width="32" height="4.5" rx="1.5" fill="#FFFFFF" />
          <path d="M34 27 H40 V31 H34 Z" fill="#F8FAFC" />
          <path d="M18 22 H23 M20 25 H25" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'shoes_sprint':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M10 18 H22 L28 24 H38 C40 24 41 26 41 28 V33 H9 V19 C9 18.4 9.4 18 10 18 Z"
            fill="#2563EB"
            stroke="#1E3A8A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="9" y="30.5" width="32" height="5.5" rx="2" fill="#FFFFFF" />
          <path d="M15 23 L23 28 M20 22 L28 27" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 27 H25" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'shoes_turbo':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M12 13 H24 V24 H37 C39 24 41 26 41 28 V34 H11 V14 C11 13.4 11.4 13 12 13 Z"
            fill="#78350F"
            stroke="#451A03"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="11" y="31" width="30" height="5" rx="1.5" fill="#292524" />
          <path d="M21 17 H25 M21 20.5 H26 M22 24 H27" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
          <rect x="12" y="13" width="12" height="3.2" fill="#92400E" />
        </svg>
      );

    case 'shoes_rocket':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M13 12 H25 V23 H37 C39 23 41 25 41 27 V32 H12 V13 C12 12.4 12.4 12 13 12 Z"
            fill="#F8FAFC"
            stroke="#64748B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="12" y="13" width="13" height="4" fill="#FACC15" />
          <rect x="12" y="29" width="29" height="4.2" rx="1.5" fill="#38BDF8" />
          <polygon points="8,24 13,22 13,30 7,28" fill="#F59E0B" />
          <polygon points="3,26 8,24 8,28" fill="#38BDF8" />
          <polygon points="15,34 22,34 18.5,42" fill="#38BDF8" />
          <polygon points="27,34 35,34 31,42" fill="#38BDF8" />
        </svg>
      );

    /* ==================== AKSESORI BIASA & VFX ==================== */
    case 'acc_shades':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="18" width="16" height="12" rx="3" fill="#0F172A" stroke="#94A3B8" strokeWidth="2" />
          <rect x="26" y="18" width="16" height="12" rx="3" fill="#0F172A" stroke="#94A3B8" strokeWidth="2" />
          <path d="M22 22 H26" stroke="#CBD5E1" strokeWidth="2.5" />
          <path d="M9 21 L14 27 M29 21 L34 27" stroke="#E2E8F0" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        </svg>
      );

    case 'visor':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="17" width="36" height="14" rx="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          <rect x="10" y="20" width="28" height="8" rx="3" fill="#22D3EE" />
          <rect x="13" y="21.5" width="10" height="2.5" rx="1" fill="#ECFEFF" />
        </svg>
      );

    case 'acc_mini_backpack':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M18 12 V8 H30 V12" fill="none" stroke="#FACC15" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="12" y="12" width="24" height="26" rx="7" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2" />
          <rect x="16" y="23" width="16" height="10" rx="3" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
          <rect x="21" y="18" width="6" height="3.5" rx="1" fill="#F8FAFC" />
        </svg>
      );

    case 'acc_pack':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="11" y="12" width="26" height="26" rx="6" fill="#D97706" stroke="#78350F" strokeWidth="2" />
          <rect x="15" y="23" width="18" height="11" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
          <path d="M18 12 V8 H30 V12" fill="none" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="18" r="3" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.2" />
        </svg>
      );

    case 'sword':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <g transform="rotate(45 24 24)">
            <rect x="21" y="5" width="6" height="24" rx="1.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.8" />
            <rect x="23" y="7" width="2" height="19" fill="#FEF08A" />
            <rect x="15" y="28" width="18" height="4.5" rx="1.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
            <rect x="21.5" y="32.5" width="5" height="9.5" rx="1.5" fill="#78350F" />
          </g>
        </svg>
      );

    case 'vfx_cyber_wings':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M22 24 L5 11 L9 22 L4 26 L14 31 L10 36 L22 30 Z" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M26 24 L43 11 L39 22 L44 26 L34 31 L38 36 L26 30 Z" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M22 25 L10 20 L15 28 Z M26 25 L38 20 L33 28 Z" fill="#A855F7" />
          <polygon points="24,19 27,25 24,31 21,25" fill="#FACC15" />
        </svg>
      );

    case 'vfx_step_aura':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="24" cy="31" rx="18" ry="7.5" fill="none" stroke="#38BDF8" strokeWidth="2.8" />
          <ellipse cx="24" cy="31" rx="11" ry="4.5" fill="none" stroke="#F97316" strokeWidth="2.4" />
          <path d="M16 12 L11 22 H16 L13 30 L21 19 H16 Z" fill="#38BDF8" />
          <path d="M32 10 C35 15 37 18 35 24 C34 27 31 28 29 26 C27 23 29 18 32 10 Z" fill="#F97316" />
          <circle cx="24" cy="14" r="2.2" fill="#FEF08A" />
        </svg>
      );
  }
};
