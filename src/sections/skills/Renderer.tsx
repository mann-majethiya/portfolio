import Image from 'next/image';
import { Chip } from '@/components/ui/Chip';
import { Container } from '@/components/ui/Container';
import { Heading } from '@/components/ui/Heading';
import { Pill } from '@/components/ui/Pill';
import { Rule } from '@/components/ui/Rule';
import { Section } from '@/components/ui/Section';
import { SkillBar } from '@/components/ui/SkillBar';
import { Reveal } from '@/components/site/Reveal';
import type { MediaRow } from '@/db/queries/media';
import { getVisibleSkillGroups } from '@/db/queries/skills';
import type { SkillsContent } from './schema';

export interface SkillsRendererProps {
  content: SkillsContent;
  anchor?: string | null;
  resolvedMedia: Record<string, MediaRow>;
}

/**
 * Technical Skills home section Renderer (light `paper` surface, DB-driven, tokens-only).
 * Loads `skill_groups` + `skills` directly and renders seeded SVG icons via `next/image` (never inlined).
 */
export async function SkillsRenderer({ content, anchor }: SkillsRendererProps) {
  const { groups, resolvedMedia } = await getVisibleSkillGroups();

  return (
    <Section id={anchor ?? 'technical-skills'} surface="paper">
      <Container>
        <div className="flex flex-col gap-[var(--skills-inner-gap)]">
          {/* Header block */}
          <Reveal className="flex flex-col gap-6">
            <Pill variant="eyebrow">{content.label}</Pill>
            <div className="layout-desktop:flex-row layout-desktop:items-end layout-desktop:justify-between flex flex-col gap-6">
              <Heading as="h2" variant="section" className="text-ink layout-desktop:shrink-0">
                {content.heading}
              </Heading>
              {content.subtitle ? (
                <p className="type-body text-ink-70 max-w-[var(--skills-subtitle-max)]">
                  {content.subtitle}
                </p>
              ) : null}
            </div>
          </Reveal>

          {/* Skill groups list with 1px rules above 01, between groups, and below 04 */}
          <Reveal className="flex flex-col">
            <Rule tone="light" />
            {groups.map(({ group, skills }) => (
              <div key={group.id} className="flex flex-col">
                <div className="tablet:py-[var(--skills-row-py-desktop)] layout-desktop:flex-row layout-desktop:items-start layout-desktop:gap-[var(--disciplines-row-gap-desktop)] flex flex-col gap-6 py-[var(--skills-row-py-mobile)]">
                  <div className="layout-desktop:flex-1 flex flex-col gap-4">
                    <div className="layout-desktop:flex-row layout-desktop:items-start layout-desktop:gap-6 flex flex-col gap-2">
                      <span className="type-ui text-accent-deep layout-desktop:w-[var(--skills-num-w)] layout-desktop:pt-2 shrink-0">
                        {group.number}
                      </span>
                      <Heading as="h3" variant="group" className="text-ink min-w-0">
                        {group.title}
                      </Heading>
                    </div>
                  </div>

                  {/* Right column: bars (2-col desktop/tablet, 1-col mobile) or chips + subtitle */}
                  <div className="layout-desktop:w-[var(--skills-right-col-w)] layout-desktop:shrink-0 w-full">
                    {group.display === 'bars' ? (
                      <div className="tablet:grid-cols-2 grid grid-cols-1 gap-[var(--skills-bars-gap)]">
                        {skills.map((skill) => {
                          const icon = skill.iconMediaId
                            ? resolvedMedia[skill.iconMediaId]
                            : undefined;

                          return (
                            <SkillBar
                              key={skill.id}
                              label={skill.name}
                              percentage={skill.level ?? 0}
                              icon={
                                icon ? (
                                  <Image
                                    src={icon.url}
                                    alt={icon.alt || skill.name}
                                    width={icon.width ?? 44}
                                    height={icon.height ?? 44}
                                    unoptimized
                                    className="size-full object-contain"
                                  />
                                ) : undefined
                              }
                            />
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-6">
                        <div className="layout-desktop:max-w-[var(--skills-chips-max)] flex max-w-[var(--skills-chips-max-tablet)] flex-wrap gap-[var(--skills-chips-gap)]">
                          {skills.map((skill) => (
                            <Chip key={skill.id}>{skill.name}</Chip>
                          ))}
                        </div>
                        {group.subtitle ? (
                          <p className="type-body text-ink-70 max-w-[var(--skills-group-subtitle-max)] [hyphens:none]">
                            {group.subtitle}
                          </p>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
                <Rule tone="light" />
              </div>
            ))}
          </Reveal>
        </div>
      </Container>
    </Section>
  );
}
