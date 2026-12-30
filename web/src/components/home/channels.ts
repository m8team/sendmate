/** The five channels, by the name their strand colour has (--strand-<name> in styles/tokens.css). */
export const CHANNELS = ['email', 'discord', 'slack', 'telegram', 'webhook'] as const;

export type Channel = (typeof CHANNELS)[number];
