import type { RealSite } from './today';

/** What does each job at Uber, from what they told in public, and what a small team can use. */
export const UBER: RealSite = {
  company: 'Uber',
  began: 'You began with one uncle, one motorbike and one button.',
  enough: 'Stop here. This is enough for the first few hundred drivers in one city. Add the other parts when your own numbers show that you need them, the way you did in the story.',
  at: {
    dns: { name: 'DNS, over several regions', text: 'Their system runs in several regions of the world. When one stops, people go to another.', yours: 'Any DNS service, such as Cloudflare or Amazon Route 53.' },
    storage: { name: 'File storage', text: 'Pages, maps and photos need a place to live, like everywhere.', yours: 'Amazon S3, Cloudflare R2, or any other object storage.' },
    lb: { name: 'Load balancers in front of every group of servers', text: 'In 2015, they told that they switch some of them off on purpose, to see if everything goes on.', yours: 'NGINX, or the load balancer of your cloud.' },
    server: { name: 'Thousands of small services', text: 'It began with two programs: one finds drivers, and one does everything else. Later, there were thousands of small ones, most of them in Go and Java.', yours: 'One program. Cut it into pieces only when many teams work on it.' },
    db: { name: 'Schemaless, on top of MySQL', text: 'Their own system, which puts the rides into many MySQL databases. Later, they built a new one from it, called Docstore.', yours: 'One PostgreSQL. It also understands maps, with the free addition PostGIS.' },
    geo: { name: 'Their own index, with H3 cells', text: 'It cuts the earth into hexagons, big ones and small ones. H3 is free for everybody.', yours: 'The geo commands of Redis. One line of code finds everybody within one kilometre.' },
    external: { name: 'Banks and payment companies in every country', text: 'In each country, people pay in another way. In many places, they still use cash.', yours: 'Stripe, or ABA PayWay in Cambodia. Send one number with each payment, and never save card numbers yourself.' },
    queue: { name: 'Apache Kafka', text: 'Lists for work that can wait. A payment that does not work goes to a second list, and is tried again later.', yours: 'BullMQ, RabbitMQ or Amazon SQS.' },
    worker: { name: 'Programs that read the lists', text: 'They send the bill, pay the driver, and check for strange rides.', yours: 'One small program that takes one job after another.' },
    live: { name: 'RAMEN', text: 'It keeps a line open to each phone, and sends only what is new.', yours: 'Socket.IO, or a service such as Pusher or Ably.' },
    detect: { name: 'A team and many models against cheating', text: 'They look for fake places, fake accounts and strange rides. Grab built such a system too, and also gives it to other companies.', yours: 'Begin with simple rules: nobody drives at 200 kilometres an hour, and nobody does 90 rides a day.' },
    gpu: { name: 'DeepETA, on their platform Michelangelo', text: 'The model corrects the time that the map calculated. It answers in a few milliseconds.', yours: 'Take the time from Google Maps or OSRM. Then add the usual delay for this hour.' },
  },
  jobs: [
    { job: 'Find the way', kinds: ['dns', 'storage'], simpler: 'Your second building only waits. At Uber, several regions work all the time.' },
    { job: 'Open the door', kinds: ['lb'], simpler: 'You have one. They have many, one after the other.' },
    { job: 'Do the thinking', kinds: ['server'], simpler: 'In the game, a driver is just free or not. In real life, the program thinks about traffic, about the next ride, and about drivers who say no.' },
    { job: 'Know who is near', kinds: ['geo'], simpler: 'You choose one size of squares. They use many sizes at the same time.' },
    { job: 'Remember every ride', kinds: ['db'], simpler: 'You have two databases. They have thousands of parts, and move rides between them while people drive.' },
    { job: 'Take the money', kinds: ['external', 'queue', 'worker'], simpler: 'You have one bank. They have many ways to pay, many currencies, and the taxes of each country.' },
    { job: 'Say what is new', kinds: ['live'], simpler: 'Your lines never break. Real phones go through tunnels, and lose the line many times in one ride.' },
    { job: 'Stop the ghosts', kinds: ['detect'], simpler: 'Yours is right after 3 seconds. In real life, it is often not sure, and then a person must look.' },
    { job: 'Guess the time', kinds: ['gpu'], simpler: 'In the game, a model just answers. The hard part is to teach it, and to teach it again when the city builds a new bridge.' },
  ],
  leftOut: [
    ['The map itself', 'Streets, one-way roads, and the small gate that every driver knows.'],
    ['Safety', 'Who is this driver? A button for emergencies, and somebody who answers at 3 in the morning.'],
    ['Fair pay for drivers', 'The price for the rider is only one half. The driver must be able to live from it.'],
    ['The law', 'Each city has other rules for taxis. Some of them say no.'],
    ['A phone without signal', 'The app must go on, and tell the server later what happened.'],
  ],
  buildIt: [
    ['One server and one PostgreSQL', 'A rider asks for a ride. A driver says yes. A ride is one row: who, from where, to where, and its state.'],
    ['A lock for the driver', 'Change the state with one command: "take this driver, if he is still free". The database makes sure that only one wins.'],
    ['Places in Redis', 'The phone sends its place every few seconds. GEOADD saves it, and GEOSEARCH finds who is near.'],
    ['A line for the map', 'Use a WebSocket. Send the place only to the one person who waits for this driver.'],
    ['Pay with cash first', 'Add online payment later, with one number for each payment.'],
    ['Try it with five friends', 'On real streets, in the rain. You will learn more than from any test.'],
  ],
};
