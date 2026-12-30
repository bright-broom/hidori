import Link from 'next/link';
import { AnswerSample, SampleProvider, SealedSample } from '@/components/about-demo';
import { OccasionLinks } from '@/components/occasion-links';
import { Phrases } from '@/components/phrases';
import { Footer, Shell } from '@/components/shell';
import { BigDate, DateTile } from '@/components/slots';
import { Actions, Button, Panel } from '@/components/ui';
import { aboutText } from '@/i18n/about';
import type { I18n } from '@/i18n/create';
import { APP_STORE_ID, MICROSOFT_STORE } from '@/lib/site';

const slot = (date: string) => ({ id: date, date, time: '19:00', text: '' });

/** 紹介ページ。何ができるかを、本物の部品を触って確かめてもらう */
export function AboutScreen({ messages: m, t, href, locale }: I18n) {
  const text = aboutText[locale];
  const { steps, sealed, features, questions } = text;
  const start = (
    <Button asChild size="lg">
      <Link href={href('/')}>{text.start}</Link>
    </Button>
  );
  const flow = [
    {
      title: steps.dates,
      body: steps.datesText,
      sample: (
        <div className="flex gap-g2">
          {['2027-05-14', '2027-05-15', '2027-05-21'].map((date) => (
            <DateTile key={date} slot={slot(date)} tone="accent" />
          ))}
        </div>
      ),
    },
    {
      title: steps.send,
      body: steps.sendText,
      sample: (
        <p className="rounded-panel rounded-bl-none bg-paper px-g4 py-g3 text-note whitespace-pre-line">
          {t(m.send.text, { title: text.demo.event })}
        </p>
      ),
    },
    {
      title: steps.decide,
      body: steps.decideText,
      sample: <BigDate slot={slot('2027-05-15')} size="hero" />,
    },
  ];
  const stores = [
    ...(APP_STORE_ID
      ? [{ url: `https://apps.apple.com/app/id${APP_STORE_ID}`, name: text.iphone }]
      : []),
    { url: MICROSOFT_STORE, name: text.windows },
  ];
  return (
    <Shell>
      <SampleProvider text={text}>
        <div className="flex flex-col gap-16 pt-g2 lg:gap-24">
          <Panel
            tone="accent"
            className="grid items-center gap-g5 lg:grid-cols-[minmax(0,1.618fr)_minmax(0,1.3fr)] lg:gap-16 lg:p-16"
          >
            <div className="flex flex-col gap-g4">
              <h1 className="text-title font-extrabold tracking-tight sm:text-hero sm:leading-tight">
                <Phrases text={text.heading} />
              </h1>
              <p className="max-w-[34rem]">{text.lead}</p>
              <div className="flex flex-wrap items-center gap-x-g4 gap-y-g2">
                {start}
                {/* iPhone・Android のアプリには、ほかのストアの案内を入れない */}
                {process.env.APP_BUILD !== '1' &&
                  stores.map(({ url, name }) => (
                    <Button
                      key={url}
                      asChild
                      variant="quiet"
                      size="sm"
                      className="px-0 [@media(display-mode:standalone)]:hidden"
                    >
                      <a href={url}>{name}</a>
                    </Button>
                  ))}
              </div>
            </div>
            <AnswerSample />
          </Panel>

          <section>
            <h2 className="text-title font-extrabold">{steps.title}</h2>
            <ol className="mt-g5 grid gap-g5 lg:grid-cols-3">
              {flow.map(({ title, body, sample }, index) => (
                <li key={title} className="flex min-w-0 flex-col">
                  <span
                    aria-hidden="true"
                    className={
                      index === 2
                        ? 'h-[5px] rounded-full bg-accent'
                        : 'h-[5px] rounded-full bg-main'
                    }
                  />
                  <h3 className="mt-g3 flex items-baseline gap-g2 text-head font-extrabold">
                    <span aria-hidden="true">{index + 1}</span>
                    {title}
                  </h3>
                  <p className="mt-g1 text-muted">{body}</p>
                  <div aria-hidden="true" className="mt-g4 flex min-h-20 items-center">
                    {sample}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="grid items-center gap-g5 rounded-panel bg-main p-g4 text-sub sm:p-g5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.618fr)] lg:gap-16 lg:p-16">
            <div>
              <h2 className="text-title font-extrabold">
                <Phrases text={sealed.title} />
              </h2>
              <p className="mt-g3">{sealed.text}</p>
              <p className="mt-g3">
                <Link
                  href={href('/privacy')}
                  className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
                >
                  {m.site.privacy}
                </Link>
              </p>
            </div>
            <SealedSample />
          </section>

          <section>
            <h2 className="text-title font-extrabold">{features.title}</h2>
            <dl className="mt-g4 grid gap-x-16 gap-y-g5 sm:grid-cols-2">
              {features.items.map(([title, body]) => (
                <div key={title}>
                  <dt className="text-head font-extrabold">{title}</dt>
                  <dd className="mt-g1 text-muted">{body}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="grid gap-g4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.618fr)] lg:gap-16">
            <h2 className="text-title font-extrabold">{questions.title}</h2>
            <Panel>
              <dl className="flex flex-col gap-g4">
                {questions.items.map(([question, reply]) => (
                  <div key={question}>
                    <dt className="font-bold">{question}</dt>
                    <dd className="text-muted">{reply}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          </section>

          <section className="flex flex-col gap-g4">
            <h2 className="text-title font-extrabold">{text.occasions}</h2>
            <OccasionLinks locale={locale} href={href} />
          </section>

          <section className="flex flex-col items-end gap-g4 text-end">
            <h2 className="text-title font-extrabold sm:text-hero">{text.end}</h2>
            <Actions>{start}</Actions>
            <div className="flex flex-wrap justify-end gap-x-g4">
              <Button asChild variant="quiet" size="sm" className="px-0">
                <a href="https://warica.bright-broom.com">{text.sibling}</a>
              </Button>
              <Button asChild variant="quiet" size="sm" className="px-0">
                <a href="https://github.com/bright-broom/hidori">{text.source}</a>
              </Button>
              <Button asChild variant="quiet" size="sm" className="px-0">
                <Link href={href('/privacy#contact')}>{m.privacy.contact}</Link>
              </Button>
              <Footer about={false} />
            </div>
          </section>
        </div>
      </SampleProvider>
    </Shell>
  );
}
