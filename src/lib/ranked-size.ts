/**
 * Words, questions and points in one ranked exam.
 * The database decides (`c_size` in the newest ranked migration); this is for the texts and
 * progress bars. Not in ranked.ts because server pages can't read values from a client module.
 */
export const RANKED_SIZE = 10;
