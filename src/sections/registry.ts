// Section registry placeholder — populated starting in Phase 2/3.
export const sectionRegistry = {} as const;

export type SectionType = keyof typeof sectionRegistry;
