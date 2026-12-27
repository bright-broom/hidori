import { Column, Shell } from '@/components/shell';
import { PageTitle, Panel } from '@/components/ui';
import type { I18n } from '@/i18n/create';

export function PrivacyScreen({ messages: { privacy: p, site } }: I18n) {
  const sections = [
    [p.sealed, p.sealedText],
    [p.server, p.serverText],
    [p.link, p.linkText],
    [p.device, p.deviceText],
    [p.deleted, p.deletedText],
  ];
  return (
    <Shell>
      <Column>
        <PageTitle title={site.privacy}>{p.lead}</PageTitle>
        <Panel tone="accent" className="text-head font-extrabold">
          <p>{p.main}</p>
        </Panel>
        <Panel className="flex flex-col gap-g5">
          {sections.map(([title, text]) => (
            <section key={title} className="flex flex-col gap-g1">
              <h2 className="text-head font-extrabold">{title}</h2>
              <p>{text}</p>
            </section>
          ))}
        </Panel>
      </Column>
    </Shell>
  );
}
