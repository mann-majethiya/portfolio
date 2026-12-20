import { z } from 'zod';

/**
 * Footer section acts as a placement/visibility block on a page.
 * All footer copy and links live solely in `site_settings.footer`.
 */
export const footerSchema = z.object({});

export type FooterContent = z.infer<typeof footerSchema>;
