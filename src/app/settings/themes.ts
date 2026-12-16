/** Colours of one drum kit theme. Page colours become CSS variables; kit colours draw the icons. */
export interface KitTheme {
  id: string;
  name: string;
  /** Kit model and finish, shown next to the name in Settings. */
  sub: { en: string; 'pt-BR': string };
  // Page colours
  dark: string;
  mid: string;
  acc: string;
  accLt: string;
  accDk: string;
  onAcc: string;
  card: string;
  stripeA: string;
  stripeB: string;
  text: string;
  soft: string;
  onDk: string;
  onDkSub: string;
  tint: string;
  line: string;
  /** Darker accent for links and icons on light backgrounds. */
  link: string;
  /** Page background behind the cards in the theme picker. */
  cream: string;
  // Kit icon colours
  shell: string;
  /** Bottom of the shell gradient (a fade or sunburst); defaults to `shell`. */
  shell2?: string;
  hw: string;
  head: string;
  /** Oyster pearl pattern on the shells. */
  zebra?: boolean;
}

export const KIT_THEMES: readonly KitTheme[] = [
  {
    id: 'walnut', name: 'Walnut & Brass',
    sub: { en: 'Default · walnut shell, brass hardware', 'pt-BR': 'Padrão · casco de nogueira, ferragens de latão' },
    dark: '#2a1a12', mid: '#3a2418', acc: '#c9973f', accLt: '#e0b45a', accDk: '#a8761f', onAcc: '#2a1a12', card: '#fffaf0',
    stripeA: '#f5ead2', stripeB: '#fbf3e3', text: '#2a1a12', soft: '#5a3d24', onDk: '#f5ecd9', onDkSub: '#e5d2a6',
    tint: '#fff1cf', line: '#e2cf9f', link: '#8a5f14', cream: '#f8efdc',
    shell: '#4a2e1e', hw: '#c9973f', head: '#f5ecd9',
  },
  {
    id: 'birch', name: 'Birch Forest',
    sub: { en: 'Michael Legacy · brown wood grain, chrome', 'pt-BR': 'Michael Legacy · madeira marrom, cromado' },
    dark: '#1a1a1c', mid: '#4a3524', acc: '#a9aeb4', accLt: '#d0d4d8', accDk: '#6e747b', onAcc: '#1a1a1c', card: '#fbf8f3',
    stripeA: '#efe6d8', stripeB: '#f6f0e5', text: '#1e1a16', soft: '#55483b', onDk: '#f3ede4', onDkSub: '#cbb9a3',
    tint: '#eadbc6', line: '#d9c8b0', link: '#5a4632', cream: '#f3ede4',
    shell: '#8e5f37', hw: '#d5d8db', head: '#1b1b1d',
  },
  {
    id: 'blue', name: 'Deep Blue Sunburst',
    sub: { en: 'Yamaha Stage Custom · deep blue sunburst, black head, chrome', 'pt-BR': 'Yamaha Stage Custom · azul sunburst, pele preta, cromado' },
    dark: '#070d1f', mid: '#12295e', acc: '#4f8fe6', accLt: '#86b4f2', accDk: '#2457b5', onAcc: '#070d1f', card: '#f6f9fe',
    stripeA: '#e0e9f8', stripeB: '#eef3fc', text: '#0b1a3a', soft: '#2b4577', onDk: '#eaf1fc', onDkSub: '#a9c0e6',
    tint: '#dae6fa', line: '#c0d2f0', link: '#1d4a9c', cream: '#e9f0fb',
    shell: '#1f56b0', shell2: '#0a1230', hw: '#d5d8db', head: '#17181b',
  },
  {
    id: 'garnet', name: 'Garnet Fade',
    sub: { en: 'Pearl Roadshow · garnet fading to near-black, chrome', 'pt-BR': 'Pearl Roadshow · grená degradê até quase preto, cromado' },
    dark: '#110406', mid: '#5a0f1c', acc: '#a11f35', accLt: '#c94a5e', accDk: '#6a1220', onAcc: '#ffffff', card: '#fff7f6',
    stripeA: '#f3e1e1', stripeB: '#fbf0ef', text: '#25090e', soft: '#63292f', onDk: '#fbeded', onDkSub: '#e6b9c0',
    tint: '#fbdfe0', line: '#e8c3c6', link: '#8a1a2c', cream: '#f8ecec',
    shell: '#7d1624', shell2: '#14050a', hw: '#d5d8db', head: '#fbf8f5',
  },
  {
    id: 'sparkle', name: 'Black Night Sparkle',
    sub: { en: 'Tama Stagestar · glossy black sparkle, chrome', 'pt-BR': 'Tama Stagestar · preto brilhante com glitter, cromado' },
    dark: '#0c0c10', mid: '#26262e', acc: '#c3c8d2', accLt: '#e2e5ec', accDk: '#7c8290', onAcc: '#0c0c10', card: '#fafafc',
    stripeA: '#e8e8ed', stripeB: '#f3f3f6', text: '#111114', soft: '#4a4a55', onDk: '#f1f1f4', onDkSub: '#b9b9c4',
    tint: '#e4e5ec', line: '#d3d4dc', link: '#4a4f5c', cream: '#f1f1f4',
    shell: '#2e2e36', shell2: '#050507', hw: '#d5d8db', head: '#141416',
  },
  {
    id: 'maple', name: 'Maple Natural',
    sub: { en: 'Ludwig Legacy · natural maple', 'pt-BR': 'Ludwig Legacy · maple natural' },
    dark: '#5a4126', mid: '#8a6a3d', acc: '#e8b85a', accLt: '#f3d089', accDk: '#a8742a', onAcc: '#3a2a16', card: '#fffdf6',
    stripeA: '#f9efd8', stripeB: '#fefaf0', text: '#3a2a16', soft: '#6b5230', onDk: '#fdf7ea', onDkSub: '#ecd9b0',
    tint: '#fbeecb', line: '#eddcb4', link: '#7f561c', cream: '#fdf7ea',
    shell: '#e3bd83', hw: '#d3d6d9', head: '#fffdf6',
  },
  {
    id: 'racer', name: 'Racer White',
    sub: { en: 'RMV Concept SRF5 · matte white, black hardware, gold stripe', 'pt-BR': 'RMV Concept SRF5 · branco fosco, ferragens pretas, faixa dourada' },
    dark: '#141414', mid: '#2a2a2a', acc: '#c8a24d', accLt: '#e0c077', accDk: '#8f6f22', onAcc: '#141414', card: '#ffffff',
    stripeA: '#efeeea', stripeB: '#f8f7f4', text: '#141414', soft: '#4a4a4a', onDk: '#f6f5f2', onDkSub: '#bdbab2',
    tint: '#f5ecd0', line: '#dcd7c8', link: '#75591a', cream: '#f6f5f2',
    shell: '#f4f3ef', hw: '#141414', head: '#efe6d2',
  },
  {
    id: 'oyster', name: 'Oyster Black Pearl',
    sub: { en: 'Ludwig 60s · black oyster pearl, white head, chrome', 'pt-BR': 'Ludwig anos 60 · black oyster pearl, pele branca, cromado' },
    dark: '#121212', mid: '#38383a', acc: '#b3afa4', accLt: '#d9d6cc', accDk: '#6f6b60', onAcc: '#121212', card: '#fbfaf6',
    stripeA: '#ebe8df', stripeB: '#f5f2ea', text: '#161616', soft: '#4d4a43', onDk: '#f4f1ea', onDkSub: '#c2beb2',
    tint: '#e6e2d6', line: '#d6d1c2', link: '#55524a', cream: '#f4f1ea',
    shell: '#8d8e90', shell2: '#1c1c1e', zebra: true, hw: '#d5d8db', head: '#f7f6f2',
  },
];

export const DEFAULT_THEME_ID = KIT_THEMES[0].id;

export function findTheme(id: string): KitTheme {
  return KIT_THEMES.find((theme) => theme.id === id) ?? KIT_THEMES[0];
}

/** The page colours of a theme as CSS custom properties. */
export function themeVariables(theme: KitTheme): Record<string, string> {
  return {
    '--t-dark': theme.dark,
    '--t-mid': theme.mid,
    '--t-acc': theme.acc,
    '--t-acc-lt': theme.accLt,
    '--t-acc-dk': theme.accDk,
    '--t-on-acc': theme.onAcc,
    '--t-card': theme.card,
    '--t-stripe-a': theme.stripeA,
    '--t-stripe-b': theme.stripeB,
    '--t-text': theme.text,
    '--t-soft': theme.soft,
    '--t-on-dk': theme.onDk,
    '--t-on-dk-sub': theme.onDkSub,
    '--t-tint': theme.tint,
    '--t-line': theme.line,
    '--t-link': theme.link,
  };
}
