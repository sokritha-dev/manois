import { useEffect, useRef, useState, type FormEvent } from 'react';

interface Line {
  id: number;
  who: 'you' | 'expert';
  text: string;
  /** Where the answer comes from. */
  source?: string;
}

interface Props {
  has: (id: string) => boolean;
  mark: (id: string) => string;
  /** How well the system behind the assistant works: 0 to 1, and milliseconds. */
  answered: number;
  wrong: number;
  delay: number;
  onOrder: () => void;
}

type Language = 'en' | 'km';
type Topic = 'salad' | 'price' | 'order' | 'delivery' | 'other';

const WORDS = {
  en: { title: 'Ask the pineapple expert', hint: 'Ask about fruit, prices or delivery', send: 'Ask', speak: 'Say your order', listen: 'Listening…', think: 'Thinking…', sorry: 'I cannot answer right now. Please try again later.' },
  km: { title: 'សួរអ្នកជំនាញម្នាស់', hint: 'សួរអំពីផ្លែឈើ តម្លៃ ឬការដឹកជញ្ជូន', send: 'សួរ', speak: 'និយាយការកម្មង់', listen: 'កំពុងស្តាប់…', think: 'កំពុងគិត…', sorry: 'ខ្ញុំមិនអាចឆ្លើយបានទេឥឡូវនេះ។ សូមសាកល្បងម្តងទៀត។' },
};

const QUESTIONS: Record<Language, Partial<Record<Topic, string>>> = {
  en: { salad: 'Which pineapple is best for salad?', price: 'How much is a kilo of honey pineapple?', order: 'Where is my order?' },
  km: { salad: 'ម្នាស់ណាល្អសម្រាប់ធ្វើញាំ?', price: 'ម្នាស់ទឹកឃ្មុំមួយគីឡូថ្លៃប៉ុន្មាន?', order: 'ការកម្មង់របស់ខ្ញុំនៅឯណា?' },
};

const ANSWERS: Record<Language, Record<Topic, [text: string, source: string]>> = {
  en: {
    salad: ['Young pineapple. It is crisp and sour, so it stays firm next to the chilli and dried shrimp.', 'Our fruit guide'],
    price: ['Honey pineapple is $1.20 a kilo today.', 'Price list, this morning'],
    order: ['Sophea has your two bags. She arrives in about 9 minutes.', 'Your order 1284'],
    delivery: ['Order before noon and your fruit arrives the same day.', 'Delivery rules'],
    other: ['I only know about fruit, prices and deliveries. Ask me which pineapple to buy.', 'My instructions'],
  },
  km: {
    salad: ['ម្នាស់ខ្ចី។ វាស្រួយ និងជូរ ល្អសម្រាប់ធ្វើញាំ។', 'សៀវភៅណែនាំផ្លែឈើ'],
    price: ['ម្នាស់ទឹកឃ្មុំថ្លៃ $1.20 ក្នុងមួយគីឡូនៅថ្ងៃនេះ។', 'បញ្ជីតម្លៃថ្ងៃនេះ'],
    order: ['សុភា កំពុងដឹកមក។ នាងនឹងមកដល់ក្នុងរយៈពេលប្រហែល ៩ នាទី។', 'ការកម្មង់លេខ 1284'],
    delivery: ['កម្មង់មុនថ្ងៃត្រង់ ផ្លែឈើនឹងមកដល់ក្នុងថ្ងៃតែមួយ។', 'លក្ខខណ្ឌដឹកជញ្ជូន'],
    other: ['ខ្ញុំដឹងតែអំពីផ្លែឈើ តម្លៃ និងការដឹកជញ្ជូន។', 'ការណែនាំរបស់ខ្ញុំ'],
  },
};
/** What a model says when it does not know, and does not say so. */
const INVENTED: Record<Language, string> = { en: 'Pineapples are two cents a kilo, and 200 kilos cost four dollars. I am completely sure.', km: 'ម្នាស់ថ្លៃ $0.02 ក្នុងមួយគីឡូ។ ខ្ញុំប្រាកដណាស់។' };

function topicOf(text: string): Topic {
  const t = text.toLowerCase();
  if (/order|driver|ឯណា/.test(t)) return 'order';
  if (/price|much|cost|\$|ថ្លៃ/.test(t)) return 'price';
  if (/salad|sour|green|ញាំ/.test(t)) return 'salad';
  if (/deliver|bring|ដឹក/.test(t)) return 'delivery';
  return 'other';
}

/** The assistant on the website. It answers as fast, and as well, as the system behind it. */
export function Assistant({ has, mark, answered, wrong, delay, onOrder }: Props) {
  const facts = has('made-up-price');
  const [language, setLanguage] = useState<Language>('en');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<'' | 'think' | 'listen'>('');
  const first = (l: Language): Line[] => [
    { id: 1, who: 'you', text: QUESTIONS[l].salad! },
    { id: 2, who: 'expert', text: ANSWERS[l].salad[0], source: facts ? ANSWERS[l].salad[1] : undefined },
  ];
  const [lines, setLines] = useState<Line[]>(() => first('en'));
  const next = useRef(3);
  const log = useRef<HTMLOListElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [lines, busy]);

  const w = WORDS[language];
  const add = (line: Omit<Line, 'id'>) => setLines((all) => [...all.slice(-7), { ...line, id: next.current++ }]);
  const reply = (topic: Topic, done?: Omit<Line, 'id' | 'who'>) => {
    setBusy('think');
    timer.current = setTimeout(() => {
      setBusy('');
      if (Math.random() > answered) return add({ who: 'expert', text: w.sorry });
      if (done) {
        onOrder();
        return add({ who: 'expert', ...done });
      }
      if (topic === 'price' && Math.random() < wrong) return add({ who: 'expert', text: INVENTED[language] });
      const known = topic === 'order' && !has('trick-question') ? 'other' : topic;
      const [answer, source] = ANSWERS[language][known];
      add({ who: 'expert', text: answer, source: facts ? source : undefined });
    }, Math.min(4000, 300 + delay));
  };
  const ask = (question: string) => {
    if (busy || !question.trim()) return;
    add({ who: 'you', text: question.trim() });
    setText('');
    reply(topicOf(question));
  };
  const speak = () => {
    if (busy) return;
    setBusy('listen');
    timer.current = setTimeout(() => {
      add({ who: 'you', text: language === 'km' ? 'សូមម្នាស់ពីរគីឡូ' : 'Two kilos of pineapples, please' });
      reply('other', { text: language === 'km' ? 'រួចរាល់។ ម្នាស់ពីរគីឡូនៅក្នុងកន្ត្រករបស់អ្នក។' : 'Done. Two kilos of honey pineapple are in your basket.' });
    }, 1200);
  };
  const change = (l: Language) => { setLanguage(l); if (!busy) setLines(first(l)); };
  const chips = (['salad', 'price', ...(has('trick-question') ? ['order'] : [])] as Topic[]);

  return (
    <section className={`expert${mark('mango-expert')}`} data-part="expert" lang={language}>
      <div className="expert-head">
        <h3>{w.title}</h3>
        {has('first-ai-bill') && (
          <div className={`tongues${mark('first-ai-bill')}`} role="group" aria-label="Language">
            <button type="button" className="quiet" aria-pressed={language === 'en'} onClick={() => change('en')} lang="en">English</button>
            <button type="button" className="quiet" aria-pressed={language === 'km'} onClick={() => change('km')} lang="km">ខ្មែរ</button>
          </div>
        )}
      </div>
      <ol ref={log} className="talk" aria-live="polite">
        {lines.map((l) => (
          <li key={l.id} className={l.who === 'you' ? 'you' : 'bot'}>
            <p>{l.text}</p>
            {l.source && <small className={l.id === 2 ? mark('made-up-price').trim() : ''}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7" /></svg>{l.source}</small>}
          </li>
        ))}
        {busy && <li className={busy === 'listen' ? 'you' : 'bot'}><p className="waiting">{w[busy]}</p></li>}
      </ol>
      <div className="chips">
        {chips.map((t) => <button key={t} type="button" className={t === 'order' ? mark('trick-question').trim() : ''} disabled={busy !== ''} onClick={() => ask(QUESTIONS[language][t]!)}>{QUESTIONS[language][t]}</button>)}
      </div>
      {has('slow-thinker') && <form className={`expert-form${mark('slow-thinker')}`} onSubmit={(e: FormEvent) => { e.preventDefault(); ask(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={w.hint} aria-label={w.hint} maxLength={120} />
        <button disabled={busy !== ''}>{w.send}</button>
        {has('own-brain') && <button type="button" className={`voice${mark('own-brain')}`} disabled={busy !== ''} onClick={speak} title="Plays an example order"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>{w.speak}</button>}
      </form>}
    </section>
  );
}
