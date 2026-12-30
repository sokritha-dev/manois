import type { RealSite } from './today';

/** What does each job at WhatsApp, from what they told in public, and what a small team can use. */
export const WHATSAPP: RealSite = {
  company: 'WhatsApp',
  began: 'You began with one letter to your grandmother.',
  enough: 'Stop here. This is enough for the first few thousand people. Add the other parts when your own numbers show that you need them, the way you did in the story.',
  at: {
    dns: { name: 'DNS, over many buildings', text: 'It is a part of Meta now, and uses its buildings all over the world.', yours: 'Any DNS service, such as Cloudflare or Amazon Route 53.' },
    lb: { name: 'Not much is public', text: 'We found no good text about this. But every system with so many machines must share out its phones.', yours: 'NGINX or HAProxy. Both can keep lines open for a long time.' },
    server: { name: 'Chat servers in Erlang', text: 'One very small process for each person. When one breaks, only this one starts again.', yours: 'One program in a language that you know. Elixir with Phoenix is close to what they do.' },
    live: { name: 'More than two million lines on one machine', text: 'In 2012 they reached this number. Later, they used about one million, so that there is room for bad days.', yours: 'Socket.IO, or a service such as Pusher or Ably.' },
    inbox: { name: 'Offline storage, on pairs of machines', text: 'Messages stay in the memory, because most of them are gone after a few seconds. They are deleted when the phone has them.', yours: 'A table with one row for each message, and a mark for "has arrived".' },
    db: { name: 'Mnesia', text: 'A database that is a part of Erlang. In 2014, they had two terabytes of it in the memory, in many small parts.', yours: 'One PostgreSQL, for people and groups.' },
    external: { name: 'Apple and Google', text: 'Only they can wake a phone. The message itself is not in the ring, or it is locked.', yours: 'Firebase Cloud Messaging. It is free, and reaches both kinds of phones.' },
    queue: { name: 'Lines inside of Erlang', text: 'Every small process has its own line of work. They watch the length of these lines all the time.', yours: 'BullMQ, RabbitMQ or Amazon SQS.' },
    worker: { name: 'Processes that bring the messages to a group', text: 'One message goes in, and many go out.', yours: 'One small program that takes one job after another.' },
    storage: { name: 'Servers only for media', text: 'In 2014, about 250 of their 550 servers did only this. The files are locked too.', yours: 'Amazon S3 or Cloudflare R2, with an address that only works for a short time.' },
    detect: { name: 'Programs that look at behaviour', text: 'They look at how an account is made, how fast it writes, and how many people report it. They do not read the messages.', yours: 'Begin with a limit: a new account can write to 20 strangers a day.' },
  },
  jobs: [
    { job: 'Find the way', kinds: ['dns', 'lb'], simpler: 'You have one building. They have many, on all continents.' },
    { job: 'Take a letter', kinds: ['server'], simpler: 'In the game, all servers do the same. There, each person has a small process, and it always lives on one machine.' },
    { job: 'Keep the lines open', kinds: ['live'], simpler: 'Your lines and your servers are two parts. At WhatsApp, the chat server does both.' },
    { job: 'Keep letters for phones that are off', kinds: ['inbox'], simpler: 'In the game, a phone is back after 15 seconds. In real life, it can take weeks.' },
    { job: 'Know who is here', kinds: ['db'], simpler: 'You ask for a phone number. They also have people with four devices, and each device has its own key.' },
    { job: 'Wake the phone', kinds: ['external'], simpler: 'You have one door to all phones. In real life, each company has its own rules.' },
    { job: 'Bring letters to a group', kinds: ['queue', 'worker'], simpler: 'With locks, a group is harder. The members first share a key, and get a new one when somebody leaves.' },
    { job: 'Keep the photos', kinds: ['storage'], simpler: 'They also make photos smaller, and delete old ones.' },
    { job: 'Stop criminals', kinds: ['detect'], simpler: 'Yours is right after 3 seconds. In real life, it also makes mistakes, and closes the account of an honest person.' },
  ],
  leftOut: [
    ['The keys', 'How two phones make a secret together, while everybody listens. This is the most beautiful part, and it is all mathematics.'],
    ['Four screens', 'Since 2021, you can use up to four more devices without the phone. Each letter is locked for each of them, one by one.'],
    ['Calls', 'Voice and video go directly from phone to phone, when this is possible.'],
    ['A new phone', 'How do your old chats come to the new one, when nobody else can read them?'],
    ['The law', 'Some countries want to read the letters, and some switch the app off.'],
  ],
  buildIt: [
    ['One server and one table', 'A message is one row: from whom, to whom, the text, a number, and "has arrived: no".'],
    ['A WebSocket', 'When a phone connects, send it all rows that have not arrived, in the right order.'],
    ['Say "I have it"', 'The phone answers with the number. Only then, you mark the row, or delete it.'],
    ['The same letter twice', 'The phone makes the number before it sends. When the number comes again, throw it away.'],
    ['Ring', 'When there is no open line, send a push with Firebase.'],
    ['Do not invent your own lock', 'Use a library that experts have checked, such as libsignal. Everybody can make a lock that he cannot open himself.'],
  ],
};
