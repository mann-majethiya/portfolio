import { Container } from '@/components/ui/Container';
import { Heading } from '@/components/ui/Heading';
import { Pill } from '@/components/ui/Pill';
import { Rule } from '@/components/ui/Rule';
import { Section } from '@/components/ui/Section';
import { ProjectMedia } from '@/components/site/ProjectMedia';
import { Reveal } from '@/components/site/Reveal';
import type { MediaRow } from '@/db/queries/media';
import { getHomeProjectsByGroup } from '@/db/queries/projects';
import type { SelectedProjectsContent } from './schema';

export interface SelectedProjectsRendererProps {
  content: SelectedProjectsContent;
  anchor?: string | null;
  resolvedMedia: Record<string, MediaRow>;
}

/**
 * Selected Projects home section Renderer (dark `ink` surface, DB-driven, tokens-only).
 * Loads published projects grouped by `homeGroup` directly so registry stays decoupled.
 */
export async function SelectedProjectsRenderer({ content, anchor }: SelectedProjectsRendererProps) {
  const { groups, resolvedMedia } = await getHomeProjectsByGroup();

  return (
    <Section id={anchor ?? 'selected-projects'} surface="ink">
      <Container>
        <div className="flex flex-col gap-[var(--projects-inner-gap)]">
          {/* Header block */}
          <Reveal className="flex flex-col gap-6">
            <Pill variant="eyebrow-muted">{content.label}</Pill>
            <div className="layout-desktop:flex-row layout-desktop:items-end layout-desktop:justify-between flex flex-col gap-6">
              <Heading as="h2" variant="section" className="text-cream layout-desktop:shrink-0">
                {content.heading}
              </Heading>
              {content.subtitle ? (
                <p className="type-body text-muted max-w-[var(--projects-subtitle-max)]">
                  {content.subtitle}
                </p>
              ) : null}
            </div>
          </Reveal>

          {/* Project groups */}
          <div className="flex flex-col gap-[var(--projects-groups-gap)]">
            {content.groups.map((group) => {
              const items = groups[group.key] ?? [];
              if (items.length === 0) return null;

              return (
                <Reveal key={group.key} className="flex flex-col">
                  <div className="pb-[var(--projects-group-pb)]">
                    <span className="type-ui text-accent">{group.label}</span>
                  </div>
                  <Rule tone="dark" />

                  <div className="layout-desktop:grid-cols-2 grid grid-cols-1 gap-[var(--projects-grid-gap)] pt-[var(--projects-grid-pt)]">
                    {items.map((project, index) => {
                      const number = String(project.homeOrder ?? 0).padStart(2, '0');
                      return (
                        <Reveal key={project.id} delay={(index % 2) * 0.08}>
                          <article className="group/card flex min-w-0 flex-col gap-[var(--projects-card-gap)] transition-transform duration-300 ease-out hover:-translate-y-1">
                            <div className="flex flex-col gap-2">
                              <div className="flex items-start justify-between gap-4">
                                <Heading
                                  as="h3"
                                  variant="card"
                                  className="text-cream min-w-0 transition-transform duration-300 ease-out group-hover/card:translate-x-1"
                                >
                                  {project.title}
                                </Heading>
                                <span className="type-ui text-accent shrink-0 pt-1 transition-transform duration-300 ease-out group-hover/card:scale-110">
                                  {number}
                                </span>
                              </div>
                              {project.subtitle ? (
                                <span className="type-ui text-muted">{project.subtitle}</span>
                              ) : null}
                            </div>

                            <ProjectMedia
                              projectTitle={project.title}
                              tabs={project.mediaTabs}
                              resolvedMedia={resolvedMedia}
                            />

                            <p className="type-body text-cream-70">{project.description}</p>

                            {project.specs.length > 0 ? (
                              <dl className="flex flex-col gap-2 border-t border-[var(--color-rule-dark)] pt-4">
                                {project.specs.map((spec) => (
                                  <div key={spec.label} className="flex justify-between gap-4">
                                    <dt className="type-meta text-muted">{spec.label}</dt>
                                    <dd className="type-meta text-cream text-right">
                                      {spec.value}
                                    </dd>
                                  </div>
                                ))}
                              </dl>
                            ) : null}
                          </article>
                        </Reveal>
                      );
                    })}
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </Container>
    </Section>
  );
}
