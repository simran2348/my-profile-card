import { createContext } from 'react';
import type { RedditStats } from '../../shared/profile';

/** The owner's Reddit stats, for the "Redditor since" panel; null when unknown. */
export const RedditStatsContext = createContext<RedditStats | null>(null);
