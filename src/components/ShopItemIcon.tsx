import React from 'react';
import { ShopItemId } from '../types/game';

interface ShopItemIconProps {
  id: ShopItemId;
  className?: string;
}

/**
 * Custom color-accurate SVG icons synchronized 1:1 with Kenzo's sprite colors.
 */
export const ShopItemIcon: React.FC<ShopItemIconProps> = ({ id, className = 'h-12 w-12' }) => {
  switch (id) {
    /* ==================== TOPI (HATS) ==================== */
    case 'cap':
      // Red Explorer Cap — bright red (#EF4444) + dark red brim (#B91C1C) + gold emblem (#FACC15)
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="16" width="28" height="14" rx="4" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
          <rect x="8" y="26" width="35" height="6" rx="2.5" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.5" />
          <rect x="17" y="19" width="10" height="6" rx="1.5" fill="#FACC15" />
          <rect x="11" y="18" width="4" height="3" rx="1" fill="#FCA5A5" opacity="0.7" />
        </svg>
      );

    case 'hat_ranger':
      // Emerald Ranger Hat — forest green (#10B981 / #047857) with amber strap (#F59E0B)
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 26 L16 12 H32 L36 26 Z" fill="#10B981" stroke="#065F46" strokeWidth="2" strokeLinejoin="round" />
          <rect x="13.5" y="21" width="21" height="5" fill="#F59E0B" />
          <rect x="21" y="21" width="6" height="5" rx="1" fill="#FEF08A" />
          <rect x="4" y="26" width="40" height="6" rx="3" fill="#047857" stroke="#064E3B" strokeWidth="1.8" />
        </svg>
      );

    case 'hat_crown':
      // Royal Gold Crown — shiny gold (#FACC15 / #D97706) + crimson ruby (#EF4444)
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

    /* ==================== BAJU (OUTFITS) ==================== */
    case 'outfit_scout':
      // Scout Vest Jacket — forest emerald (#15803D) with tan vest & gold K badge
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M14 10 H34 L41 18 L36 23 L33 20 V38 H15 V20 L12 23 L7 18 Z"
            fill="#15803D"
            stroke="#14532D"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="20" y="12" width="8" height="25" fill="#0F172A" opacity="0.25" />
          <rect x="17" y="24" width="6" height="5" rx="1" fill="#F59E0B" />
          <rect x="25" y="24" width="6" height="5" rx="1" fill="#F59E0B" />
          <circle cx="24" cy="17" r="3" fill="#FACC15" />
        </svg>
      );

    case 'cape':
      // Hero Cape Suit — flowing crimson cape (#DC2626) + royal blue tunic (#2563EB)
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M13 13 H35 L42 39 H6 Z" fill="#DC2626" stroke="#991B1B" strokeWidth="2" strokeLinejoin="round" />
          <rect x="15" y="13" width="18" height="20" rx="2" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.8" />
          <circle cx="16" cy="14" r="2.5" fill="#FACC15" />
          <circle cx="32" cy="14" r="2.5" fill="#FACC15" />
          <text x="24" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="900" fontFamily="sans-serif">
            K
          </text>
        </svg>
      );

    case 'outfit_cyber':
      // Cyber Knight Armor — titanium slate (#E2E8F0) + cyan core (#38BDF8) + gold trim (#FACC15)
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M12 11 H36 L42 19 L36 24 L34 22 V38 H14 V22 L12 24 L6 19 Z"
            fill="#CBD5E1"
            stroke="#475569"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="14" y="12" width="20" height="4" fill="#FACC15" />
          <polygon points="24,18 29,24 24,30 19,24" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
          <rect x="16" y="33" width="16" height="3" fill="#FACC15" />
        </svg>
      );

    /* ==================== SEPATU (SHOES) ==================== */
    case 'shoes_sprint':
      // Crimson Sprint Shoes — bright red sneakers (#EF4444) with white sole & stripes
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M10 18 H22 L28 24 H38 C40 24 41 26 41 28 V33 H9 V19 C9 18.4 9.4 18 10 18 Z"
            fill="#EF4444"
            stroke="#991B1B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="9" y="31" width="32" height="4.5" rx="1.5" fill="#F8FAFC" />
          <path d="M16 23 L22 28 M21 22 L27 27" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'shoes_turbo':
      // Turbo Sky Boots — electric sky blue (#0EA5E9) with bright white speed wing
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M12 13 H24 V24 H37 C39 24 41 26 41 28 V34 H11 V14 C11 13.4 11.4 13 12 13 Z"
            fill="#0EA5E9"
            stroke="#0369A1"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="11" y="31" width="30" height="4.5" rx="1.5" fill="#E0F2FE" />
          <path d="M6 17 L15 20 L8 23 L14 26" fill="none" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'shoes_rocket':
      // Hyper Gold Jet-Boots — golden boots (#FACC15 / #D97706) with cyan/orange jet flame
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M13 12 H25 V23 H37 C39 23 41 25 41 27 V32 H12 V13 C12 12.4 12.4 12 13 12 Z"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="12" y="29" width="29" height="4" rx="1.5" fill="#92400E" />
          <polygon points="15,34 22,34 18.5,43" fill="#38BDF8" />
          <polygon points="27,34 35,34 31,42" fill="#F97316" />
          <rect x="15" y="16" width="7" height="3" rx="1" fill="#38BDF8" />
        </svg>
      );

    /* ==================== AKSESORI (ACCESSORIES) ==================== */
    case 'visor':
      // Cyber Visor — dark frame (#0F172A) + glowing cyan lens (#22D3EE)
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="17" width="36" height="14" rx="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          <rect x="10" y="20" width="28" height="8" rx="3" fill="#22D3EE" />
          <rect x="13" y="21.5" width="10" height="2.5" rx="1" fill="#ECFEFF" />
        </svg>
      );

    case 'acc_pack':
      // Explorer Backpack — warm amber-brown pack (#D97706 / #78350F) + cyan shield sensor
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="11" y="12" width="26" height="26" rx="6" fill="#D97706" stroke="#78350F" strokeWidth="2" />
          <rect x="15" y="23" width="18" height="11" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
          <path d="M18 12 V8 H30 V12" fill="none" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="18" r="3" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.2" />
        </svg>
      );

    case 'sword':
      // Golden Hero Blade — bright gold blocky blade (#FACC15 / #FEF08A) + brown hilt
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
  }
};
