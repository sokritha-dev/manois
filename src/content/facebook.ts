import type { RealSite } from './today';

/** What does each job at Facebook, from what they told in public, and what a small team can use. */
export const FACEBOOK: RealSite = {
  company: 'Facebook',
  began: 'You began with one small computer in a student room.',
  enough: 'Stop here. This is enough for your first few thousand people. Add the other parts when your own numbers show that you need them, the way you did in the story.',
  at: {
    dns: { name: 'Their own DNS servers', text: 'They stand in many places in the world. In October 2021, they all left the internet at the same time, and the website was gone.', yours: 'Any DNS service, such as Cloudflare or Amazon Route 53.' },
    storage: { name: 'Haystack', text: 'It packs many photos into big files, and remembers in memory where each one begins.', yours: 'Amazon S3 or Cloudflare R2. They pack the files for you, and you never see it.' },
    cdn: { name: 'A CDN of their own', text: 'At first, companies such as Akamai carried the photos. Now their own machines stand in many cities and inside internet companies.', yours: 'Cloudflare, Amazon CloudFront or Fastly.' },
    captcha: { name: 'Many checks, one after the other', text: 'Some look at the moment when an account is opened. Others look at what the account does later. Most fake accounts disappear within minutes.', yours: 'Cloudflare Turnstile or hCaptcha at the sign-up page, and a limit for new accounts.' },
    lb: { name: 'Katran', text: 'It shares the requests between very many servers. Everybody can use its program for free.', yours: 'NGINX, or the load balancer of your cloud.' },
    live: { name: 'Chat servers, first written in Erlang', text: 'Erlang is a language from the telephone world. It was made to keep very many lines open at the same time.', yours: 'Socket.IO, or a service such as Pusher or Ably.' },
    server: { name: 'One very big program in PHP and Hack', text: 'The first version was written in PHP. Later, they made their own language from it, called Hack, and a faster way to run it, called HHVM.', yours: 'One program in the language that you know best.' },
    db: { name: 'MySQL, split into very many parts', text: 'Even after 20 years, the friendships and posts are in MySQL. They wrote their own way to save the data on the disk, called MyRocks.', yours: 'One PostgreSQL or MySQL. Split it only when it is really full.' },
    cache: { name: 'Memcache, with leases', text: 'A very big memory on many machines. "Only one asks" is their idea.', yours: 'Redis or Valkey.' },
    feed: { name: 'Multifeed', text: 'It keeps the newest posts of everybody in memory, and collects them when somebody opens the page.', yours: 'Begin with one question to PostgreSQL. Later, keep lists in Redis.' },
    graph: { name: 'TAO', text: 'It keeps people and things as points, and what is between them as lines. The data under it is in MySQL.', yours: 'A table with two columns, "who" and "friend of whom". It is enough for a long time.' },
    gpu: { name: 'Their own ranking models', text: 'Many models work together. They choose a few posts from more than a thousand, each time you open the page.', yours: 'Show the newest first. Then try a simple rule, such as "best friends first".' },
    release: { name: 'Step by step, and tested first', text: 'New programs go to their own staff first, then to a few people, and then to everybody. After 2021, they also promised better tests for changes in the network.', yours: 'GitHub Actions, and a way to go back with one click.' },
  },
  jobs: [
    { job: 'Be found', kinds: ['dns'], simpler: 'You have two places. They have many big buildings on several continents, with their own lines between them.' },
    { job: 'Show the photos', kinds: ['cdn', 'storage'], simpler: 'You pack the photos once. They also move old photos to cheaper disks, and keep several copies of each.' },
    { job: 'Open the door', kinds: ['captcha', 'lb'], simpler: 'You check at the door only. They look at each account again and again, for as long as it exists.' },
    { job: 'Do the thinking', kinds: ['server'], simpler: 'You have one program. They also have one very big program, and many smaller services behind it.' },
    { job: 'Talk at once', kinds: ['live'], simpler: 'Your server only sends. Theirs must also know who is online, on which phone, and what was not read yet.' },
    { job: 'Remember', kinds: ['db', 'cache'], simpler: 'You split the people by hand between two databases. They move people between thousands of parts, while everything works.' },
    { job: 'Show what is new', kinds: ['feed', 'gpu'], simpler: 'In the game, a model just answers. The hard part is to decide what is good for people, and not only what they click.' },
    { job: 'Know who knows whom', kinds: ['graph'], simpler: 'Your map answers one kind of question. TAO also checks who may see what, for each photo and each word.' },
    { job: 'Change without fear', kinds: ['release'], simpler: 'You tried one change. They bring out very many changes every day.' },
  ],
  leftOut: [
    ['Who may see what (privacy)', 'Each post has its own list of people. This must be checked every time.'],
    ['Search', 'Finding one "Dara" between ten thousand of them.'],
    ['Advertising', 'It pays for everything. It is a system as big as the rest.'],
    ['Bad posts', 'People and programs must find them, in hundreds of languages.'],
    ['Messages on your phone', 'When the website is closed, somebody must still tell you about the baby.'],
  ],
  buildIt: [
    ['One server and one PostgreSQL', 'People sign in, write a post, and add a friend. A friendship is one row with two names.'],
    ['One page with the news', 'Ask the database for the newest 20 posts of your friends. With the right index, this is fast enough for thousands of people.'],
    ['Photos in object storage, with a CDN', 'Make a small copy of each photo when it arrives. Never send the big one to a phone.'],
    ['A chat with WebSocket', 'Save each message first, and then send it. When the line breaks, the phone asks for what it missed.'],
    ['A cache for popular profiles', 'Add Redis when the profile page gets slow, not before.'],
    ['A robot check and a daily backup', 'Before you tell a newspaper about your website.'],
  ],
};
