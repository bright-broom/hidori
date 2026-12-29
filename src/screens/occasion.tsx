import Link from 'next/link';
import { MessageSample } from '@/components/message-sample';
import { OccasionLinks } from '@/components/occasion-links';
import { Phrases } from '@/components/phrases';
import { Footer, Shell } from '@/components/shell';
import { DateTile } from '@/components/slots';
import { Actions, Button, Panel } from '@/components/ui';
import type { I18n } from '@/i18n/create';
import { occasionShared, occasionText } from '@/i18n/occasions';
import { occasions, type Occasion } from '@/lib/occasions';

/** 用途別の紹介ページ。コツと文例を読んで、用途に合った内容で始められる */
export function OccasionScreen({
  occasion,
  messages: m,
  href,
  locale,
  from,
}: I18n & { occasion: Occasion }) {
  const text = occasionText[locale][occasion];
  const shared = occasionShared[locale];
  const { times, dates } = occasions[occasion];
  const start = (
    <Button asChild size="lg">
      <Link href={`${href('/')}?for=${occasion}`}>{shared.start}</Link>
    </Button>
  );
  return (
    <Shell>
      <div className="flex flex-col gap-16 pt-g2 lg:gap-24">
        <Panel
          tone="accent"
          className="grid items-center gap-g5 lg:grid-cols-[minmax(0,1.618fr)_minmax(0,1fr)] lg:gap-16 lg:p-16"
        >
          <div className="flex flex-col gap-g4">
            <h1 className="text-title font-extrabold tracking-tight sm:text-hero sm:leading-tight">
              <Phrases text={text.heading} />
            </h1>
            <p className="max-w-[34rem]">{text.lead}</p>
            <div className="flex">{start}</div>
          </div>
          <div className="flex min-w-0 flex-col gap-g3 rounded-panel bg-paper p-g4">
            <p className="text-note text-muted">{shared.sample}</p>
            <p className="text-head font-extrabold">{m.create.presets[occasion]}</p>
            <div className="flex flex-wrap items-center gap-g2">
              {times.map((time) => (
                <span
                  key={time}
                  className="rounded-control bg-main px-g3 py-g1 text-note font-bold text-sub"
                >
                  {from(time)}
                </span>
              ))}
            </div>
            <p className="mt-g2 text-note text-muted">{shared.pick}</p>
            <div className="flex flex-wrap gap-g2">
              {dates.map((date) => (
                <DateTile key={date} slot={{ id: date, date, time: '', text: '' }} tone="soft" />
              ))}
            </div>
          </div>
        </Panel>

        <section>
          <h2 className="text-title font-extrabold">{shared.tips}</h2>
          <dl className="mt-g4 grid gap-x-16 gap-y-g5 sm:grid-cols-2">
            {text.tips.map(([title, body]) => (
              <div key={title}>
                <dt className="text-head font-extrabold">{title}</dt>
                <dd className="mt-g1 text-muted">{body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h2 className="text-title font-extrabold">{shared.messages}</h2>
          <p className="mt-g1 text-muted">{shared.messagesNote}</p>
          <ul className="mt-g4 grid gap-4 lg:grid-cols-3">
            {text.messages.map(([title, body]) => (
              <li key={title}>
                <MessageSample title={title} text={body} />
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-g4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.618fr)] lg:gap-16">
          <h2 className="text-title font-extrabold">{shared.questions}</h2>
          <Panel>
            <dl className="flex flex-col gap-g4">
              {text.questions.map(([question, reply]) => (
                <div key={question}>
                  <dt className="font-bold">{question}</dt>
                  <dd className="text-muted">{reply}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        </section>

        <section className="flex flex-col gap-g4">
          <h2 className="text-head font-extrabold">{shared.others}</h2>
          <OccasionLinks locale={locale} href={href} current={occasion} />
          <Actions>{start}</Actions>
          <Footer />
        </section>
      </div>
    </Shell>
  );
}
