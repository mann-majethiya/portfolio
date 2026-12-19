export type RuleTone = 'dark' | 'light' | 'light-about';

const toneClasses: Record<RuleTone, string> = {
  dark: 'bg-rule-dark',
  light: 'bg-rule-light',
  'light-about': 'bg-rule-light-about',
};

export interface RuleProps {
  tone?: RuleTone;
  className?: string;
}

export function Rule({ tone = 'dark', className = '' }: RuleProps) {
  return (
    <div role="separator" className={`h-px w-full ${toneClasses[tone]} ${className}`.trim()} />
  );
}
