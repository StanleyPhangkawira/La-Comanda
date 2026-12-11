import React from 'react';
import type { BistroUpgradeId, BoosterId, QolUnlockId } from '../types/game';

/**
 * Typed registry of custom hand-painted 2D game assets sliced from batch sprite sheets
 * under `/public/assets/custom/`.
 */
export const CUSTOM_UI_ART = {
  logo: '/assets/custom/ui/logo_la_comanda.png',
  coin: '/assets/custom/ui/icon_coin.png',
  diamond: '/assets/custom/ui/icon_diamond.png',
  star: '/assets/custom/ui/icon_star.png',
  flame: '/assets/custom/ui/icon_flame.png',
  trophy: '/assets/custom/ui/icon_trophy.png',
  heart: '/assets/custom/ui/icon_heart.png',
  stampPaid: '/assets/custom/ui/stamp_paid.png',
  navMap: '/assets/custom/ui/nav_map.png',
  navShop: '/assets/custom/ui/nav_shop.png',
  navAlmanac: '/assets/custom/ui/nav_almanac.png',
  navTopics: '/assets/custom/ui/nav_topics.png',
  navRecipes: '/assets/custom/ui/nav_recipes.png',
  bubbleCloche: '/assets/custom/ui/bubble_cloche.png',
  bubbleCooking: '/assets/custom/ui/bubble_cooking.png',
  bubbleTapas: '/assets/custom/ui/bubble_tapas.png',
  bubbleDessert: '/assets/custom/ui/bubble_dessert.png',
  bubbleMenu: '/assets/custom/ui/bubble_menu.png',
  bubbleCamera: '/assets/custom/ui/bubble_camera.png',
  bubbleCritic: '/assets/custom/ui/bubble_critic.png',
  qolQuestSlot: '/assets/custom/ui/qol_quest_slot.png',
  qolFastRefresh: '/assets/custom/ui/qol_fast_refresh.png',
} as const;

export type CustomUiArtKey = keyof typeof CUSTOM_UI_ART;

export const CUSTOM_SHOP_UPGRADE_ART: Record<BistroUpgradeId, string> = {
  espresso_pass: '/assets/custom/shop/shop_espresso_pass.webp',
  velvet_cushions: '/assets/custom/shop/shop_velvet_cushions.webp',
  drink_cooler: '/assets/custom/shop/shop_drink_cooler.webp',
  bus_cart: '/assets/custom/shop/shop_bus_cart.webp',
  tip_jar: '/assets/custom/shop/shop_tip_jar.webp',
};

export const CUSTOM_BOOSTER_ART: Record<BoosterId, string> = {
  calm_bell: '/assets/custom/shop/item_calm_bell.webp',
  opening_capital: '/assets/custom/shop/item_opening_capital.webp',
  streak_shield: '/assets/custom/shop/item_streak_shield.webp',
};

export const CUSTOM_REVEAL_TOKEN_ART = '/assets/custom/shop/item_reveal_token.webp';

export const CUSTOM_QOL_ART: Record<QolUnlockId, string> = {
  extra_quest_slot: CUSTOM_UI_ART.qolQuestSlot,
  fast_quest_refresh: CUSTOM_UI_ART.qolFastRefresh,
};

export const CUSTOM_PORTRAIT_ART = {
  server: '/assets/custom/portraits/portrait_server.webp',
  chef: '/assets/custom/portraits/portrait_chef.webp',
  stylist: '/assets/custom/portraits/portrait_stylist.webp',
  critic: '/assets/custom/portraits/portrait_critic.webp',
} as const;

export type CustomPortraitKey = keyof typeof CUSTOM_PORTRAIT_ART;

export const CUSTOM_WORLD_MAP_PANORAMAS: Partial<Record<number, string>> = {
  1: '/assets/custom/maps/map_w01_cafe.webp',
  2: '/assets/custom/maps/map_w02_patio.webp',
};

export interface GameArtIconProps {
  name: CustomUiArtKey;
  className?: string;
  alt?: string;
}

/** Crisp, non-draggable hand-painted 2D icon helper for HUD, menus, shops, and modals. */
export const GameArtIcon: React.FC<GameArtIconProps> = ({
  name,
  className = 'w-5 h-5',
  alt = '',
}) => (
  <img
    src={CUSTOM_UI_ART[name]}
    alt={alt}
    aria-hidden={alt === '' ? true : undefined}
    decoding="async"
    draggable={false}
    referrerPolicy="no-referrer"
    className={`inline-block object-contain select-none shrink-0 pointer-events-none ${className}`}
  />
);
