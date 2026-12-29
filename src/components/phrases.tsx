import { Fragment } from 'react';

/** 言葉のまとまりごとに改行する。英語の単語の間は空ける */
export const Phrases = ({ text }: { text: readonly string[] }) =>
  text.map((phrase, index) => (
    <Fragment key={phrase}>
      {index > 0 && /[a-z.]$/i.test(text[index - 1]) && ' '}
      <span className="inline-block">{phrase}</span>
    </Fragment>
  ));
