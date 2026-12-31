import { Screen, Shell } from '@/components/shell';
import { PageTitle, Panel } from '@/components/ui';
import type { I18n } from '@/i18n/create';
import { CONTACT } from '@/lib/site';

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
      <Screen
        smile={1}
        stage={
          <>
            <PageTitle title={site.privacy}>{p.lead}</PageTitle>
            <p className="mt-g3 text-head font-extrabold">{p.main}</p>
          </>
        }
      >
        <Panel className="flex flex-col gap-g5">
          {sections.map(([title, text]) => (
            <section key={title} className="flex flex-col gap-g1">
              <h2 className="text-head font-extrabold">{title}</h2>
              <p>{text}</p>
            </section>
          ))}
          <section id="contact" className="flex flex-col gap-g1">
            <h2 className="text-head font-extrabold">{p.contact}</h2>
            <p>{p.contactText}</p>
            <a
              href={`mailto:${CONTACT}`}
              className="inline-flex min-h-11 items-center self-start font-bold wrap-anywhere underline underline-offset-4"
            >
              {CONTACT}
            </a>
          </section>
        </Panel>
      </Screen>
    </Shell>
  );
}
