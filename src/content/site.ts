import { CHALLENGES } from './challenges';

/** What the business adds to its website before each chapter, and what that does to the system behind it. */
export interface Feature {
  name: string;
  why: string;
  means: string;
}

const FEATURES: Record<string, Feature> = {
  'static-page': {
    name: 'One page',
    why: 'People keep asking what a kilo costs and when you are open. You make one page that answers both.',
    means: 'The page is the same for everyone, so no code has to run.',
  },
  'open-the-shop': {
    name: 'Order button',
    why: 'Your aunt wants to order pineapples without calling you, and she is not the only one.',
    means: 'Every order is different. Something has to receive it, and work on it.',
  },
  'forgetful-server': {
    name: 'Order numbers',
    why: 'Two customers fought about the same bag. From now on, everybody gets a number.',
    means: 'A number is only useful when somebody still knows it an hour later.',
  },
  'bigger-server': {
    name: 'Is it ready?',
    why: 'People walk to your stall, and their fruit is not packed yet. Now they can look on your page first.',
    means: 'They look again and again, and your server has to answer each time.',
  },
  'growing-line': {
    name: 'Share button',
    why: 'Customers want to show their friends where they buy. You add a share button. The first person to press it is a food blogger.',
    means: 'One click can now bring hundreds of requests a second.',
  },
  'moving-day': {
    name: 'Your own name',
    why: 'Your old address was long, and nobody could remember it. So you bought a short name of your own.',
    means: 'Customers now type the name. Something has to look up which address belongs to it.',
  },
  photos: {
    name: 'Photo gallery',
    why: '"Are they really that yellow?" People want to see the fruit before they pay, so your sister takes photos.',
    means: 'Photos are heavy. Four of five requests will now ask for a picture.',
  },
  'same-page': {
    name: 'Deal of the day',
    why: 'Regular customers ask for a reason to come back every morning. You give them one cheap deal a day.',
    means: 'Everyone will read the same few pages, again and again.',
  },
  'guessed-passwords': {
    name: 'Customer accounts',
    why: 'People are tired of typing their address each time. They can now sign in, and you remember it for them.',
    means: 'You keep passwords and addresses. That is something worth stealing.',
  },
  'cafe-wifi': {
    name: 'Secure connection',
    why: 'Browsers show the words "not secure" next to your name, and careful customers stop before they sign in.',
    means: 'Passwords travel across networks that are not yours. Anyone there can listen.',
  },
  'slow-checkout': {
    name: 'Online payment',
    why: 'Half of your customers no longer carry cash. You connect the shop to a bank.',
    means: 'Each order now waits for a computer that is not yours, and it takes 1.5 seconds.',
  },
  'day-and-night': {
    name: 'Lunch boxes',
    why: 'Offices nearby ask for cut pineapple at noon. You add lunch boxes to the menu.',
    means: 'Traffic now comes in waves: a rush at noon, and almost nothing at night.',
  },
  'month-end': {
    name: 'Office invoices',
    why: 'Offices do not want to pay for each lunch box. They get one invoice a month, on its last day.',
    means: 'One page is asleep for a month, and then everyone opens it in the same ten seconds.',
  },
  'machine-dies': {
    name: 'Same-day delivery',
    why: 'Restaurants start to plan their evening menu around you. You promise delivery on the same day.',
    means: 'An hour offline now means empty plates in the evening. One broken machine must not stop you.',
  },
  'in-the-dark': {
    name: 'Shop status',
    why: 'After that bad Sunday, customers want to know if the shop is open. A small light on the page now tells them.',
    means: 'To show a light, you must know yourself if the shop works. Right now you do not.',
  },
  'dangerous-search': {
    name: 'Search box',
    why: 'You sell 200 kinds of fruit, and nobody can find the dragon fruit. An intern adds a search box in one afternoon.',
    means: 'For the first time, visitors can type anything they like into your system.',
  },
  'friday-release': {
    name: 'Reviews',
    why: 'People trust other people more than they trust you. They can now give stars to your fruit.',
    means: 'Your developers change the site every day now. Each change can break it.',
  },
  'database-dies': {
    name: 'Loyalty points',
    why: 'Every kilo earns a point, and ten points are a free pineapple. Customers check their points more often than the weather.',
    means: 'People forgive a slow shop. They do not forgive a shop that loses their points.',
  },
  'wrong-button': {
    name: 'Order history',
    why: '"The same as last week, please." Customers can now see their old orders, and order them again with one click.',
    means: 'Old orders are worth something now, so losing them hurts.',
  },
  'master-key': {
    name: 'Change an order',
    why: '"Can I still add two kilos?" Forty people in your office can now open any order and change it for a customer.',
    means: 'Each of those forty passwords opens every order. It is enough if one of them is stolen.',
  },
  'friend-in-trouble': {
    name: 'Live delivery map',
    why: '"Where is my driver?" is the question your team hears most. A partner company offers a live map.',
    means: 'Your shop now depends on a partner. When they are slow, you may become slow too.',
  },
  'jealous-rival': {
    name: 'Lowest price promise',
    why: 'You are big enough to promise the lowest price in town, in large letters on the front page.',
    means: 'Customers love it. Your competitors do not, and one of them plays dirty.',
  },
  'too-many-writes': {
    name: 'Ripeness meter',
    why: 'Each fruit now shows how ripe it is. The numbers come from small sensors in the trees of a thousand farms.',
    means: 'Almost every request now changes data, and no single database can keep up.',
  },
  'three-teams': {
    name: 'Order updates',
    why: 'Packed, on the road, delivered: customers get a message on Telegram at each step.',
    means: 'More and more teams want to know about the same order.',
  },
  'leaked-key': {
    name: 'Deal for other websites',
    why: 'Food websites want to show your deal of the day. A developer writes an example for them and puts it online.',
    means: 'Your parts use one secret key to reach your data. He tested the example with the real one.',
  },
  'flash-sale': {
    name: 'One-dollar sale',
    why: 'Marketing buys time on television: pineapples for one dollar, while the advert is on.',
    means: 'Ten times your normal traffic arrives in seconds, and leaves just as fast.',
  },
  'live-driver': {
    name: 'Moving map',
    why: 'The map used to show one picture a minute. Now the driver moves while you watch.',
    means: 'People keep the map open for half an hour, and their phones never stop asking.',
  },
  'back-door': {
    name: 'Partner portal',
    why: 'Farmers and drivers get their own page. To save time, somebody opened a few extra addresses to the internet.',
    means: 'There is now more than one way into your building.',
  },
  'ransom-note': {
    name: 'Weekly box',
    why: 'Families want fruit every Monday without thinking about it. They pay for three months at once.',
    means: 'You now owe people fruit for months. If the list is gone, nobody knows who paid.',
  },
  'second-city': {
    name: 'Every province',
    why: 'People in every province ask for your fruit. You add a list of provinces and hire drivers everywhere.',
    means: 'The whole country now depends on one building full of servers. That building stands next to a river.',
  },
  'opening-night': {
    name: 'New Year gifts',
    why: 'For Khmer New Year, people can send a gift box to anyone in the country, with a card.',
    means: 'Every feature you ever built is used on the same day, by everyone.',
  },
  'mango-expert': {
    name: 'Pineapple expert',
    why: 'Customers have a thousand questions, and your team has one phone. An assistant on the website now answers them, day and night.',
    means: 'A normal request takes 40 milliseconds. Writing an answer to a free question takes 2.4 seconds.',
  },
  'made-up-price': {
    name: 'Answers with sources',
    why: 'People believed a price that the assistant invented. From now on, it shows where each answer comes from.',
    means: 'The assistant does not know your real prices.',
  },
  'first-ai-bill': {
    name: 'Two languages',
    why: 'Grandmothers want to talk to the assistant too. It now speaks Khmer and English.',
    means: 'Three times as many questions arrive, and you pay for every answer.',
  },
  'trick-question': {
    name: 'Where is my order?',
    why: '"Where is my order?" is still the most common question. The assistant can now look it up.',
    means: 'The assistant can see customer data. Anyone who can talk to it can try to talk it out of that data.',
  },
  'own-brain': {
    name: 'Order by voice',
    why: 'Drivers, cooks and grandparents have no free hand to type. They can now say what they want.',
    means: 'Your orders depend on an AI company on the other side of the world.',
  },
};

Object.assign(FEATURES, {
  'price-copier': {
    name: 'Prices to compare',
    why: 'A big website lists the cheapest fruit in town. You ask to be on it, and new customers come from there.',
    means: 'The website does not call you to ask. Its program looks at your prices, again and again.',
  },
  'lunch-bell': {
    name: 'Office orders',
    why: 'Offices order together at noon. One person clicks, and the whole floor eats.',
    means: 'All of these orders arrive in the same few seconds.',
  },
  'slow-thinker': {
    name: 'Talk to the expert',
    why: 'Customers do not only ask one question. They like the assistant, and have long talks with it.',
    means: 'Long talks keep a line open, and every open line keeps a place on a server.',
  },
  'card-gift': {
    name: 'Your own signature',
    why: 'Customers want to give their card to somebody else. They can now sign for it with their own phone.',
    means: 'Somebody has to check that the signature is real, before the card moves.',
  },
  'club-card': {
    name: 'Club card',
    why: 'Shops in five countries want one card that works everywhere. It shows the same points everywhere.',
    means: 'The list of cards belongs to nobody. Your server has to learn how to ask it.',
  },
  'slow-pages': {
    name: 'Give a card away',
    why: 'Your card is yours, so you can give it to your sister. One click, and it is hers.',
    means: 'Every gift has to be written on the shared list, and that takes its time.',
  },
  'network-fees': {
    name: 'A card in every box',
    why: 'Marketing puts a new club card in every box of fruit. Children collect them.',
    means: 'Each card is one more change on the shared list, and each change has a price.',
  },
  'card-search': {
    name: 'Partner shops',
    why: 'Four thousand bakeries and hotels give a small gift to every member. They check the card first.',
    means: 'The shared list is safe, but nobody made it for searching.',
  },
  'open-vault': {
    name: 'Fruit for schools',
    why: 'Members put a little money together, and it buys fruit for schools. Everybody can see where each dollar goes.',
    means: 'A program holds the money. The whole world can read that program, and look for mistakes in it.',
  },
  'film-by-post': {
    name: 'Send me the disc',
    why: 'People choose a film on your page, and the postman brings it. No shop, no queue, no rain.',
    means: 'Each disc can only be in one house. Somebody has to know in which one.',
  },
  'press-play': {
    name: 'Watch now',
    why: 'The disc needs two days. The film is over in two hours. Now people can start watching at once.',
    means: 'A page is sent once. A film is sent piece by piece, for two hours, to everybody who watches.',
  },
  'three-dark-days': {
    name: 'Where is my disc?',
    why: 'People stand at the window and wait for the postman. Now they can look on your page.',
    means: 'The answer is in one database. So is every other answer.',
  },
  'many-small': {
    name: 'Go on watching',
    why: 'People fall asleep in the middle of a film. The next evening, it goes on at the same second.',
    means: 'Every phone tells your server again and again where it is in the film.',
  },
  'the-monkey': {
    name: 'Open without a break',
    why: 'Your page now shows for how many days nothing went wrong. The team is proud of the number.',
    means: 'From now on, everybody can see it when you fail.',
  },
  'the-long-list': {
    name: 'What you watched',
    why: '"What was the name of that film with the flying horse?" Now people can look back at everything they ever watched.',
    means: 'The list of each viewer gets longer every evening, and nobody ever deletes anything.',
  },
  'next-door': {
    name: 'Sharp pictures (HD)',
    why: 'New televisions are huge, and on them your films look like soup. Now they are sharp.',
    means: 'A sharp picture has many more pieces. All of them travel in the evening, at the same time.',
  },
  'sick-star': {
    name: 'Stars',
    why: 'People ask, "Is it any good?" Now they can see what others thought.',
    means: 'A small service of its own counts the stars, and your page asks it every time.',
  },
  'christmas-eve': {
    name: 'Films for the family',
    why: 'Everybody is home for the holidays. You put together some films that all of them like.',
    means: 'It will be the busiest evening of the year, and nobody at your company wants to work.',
  },
  'same-front-page': {
    name: 'Rows made for you',
    why: 'You liked the dinosaur? Then you may like these four too. Every viewer sees other rows.',
    means: 'One page for everybody was easy. Now you make a new one for each of 13 million people.',
  },
  'mad-television': {
    name: 'On every screen',
    why: 'People watch on phones, on game consoles, and on televisions that you have never heard of.',
    means: 'You do not write the software for all of them. Some of it will be bad.',
  },
  'which-part': {
    name: 'Is it only me?',
    why: 'When the picture stops, people ask their neighbours. Now your page says if everything works.',
    means: 'To tell them, you have to know it yourself.',
  },
  'one-film-many-sizes': {
    name: 'Choose the picture',
    why: 'Small for the bus, normal for the sofa, very sharp for the big television.',
    means: 'Every film must be ready in many sizes, before the first person asks for it.',
  },
  'every-press': {
    name: 'The five most loved',
    why: 'People like to watch what others watch. This list is new every hour.',
    means: 'To count, somebody has to hear about every press of a button.',
  },
  'the-big-fight': {
    name: 'A live show',
    why: 'Sport is what people still watch at the same moment. You want to be there too.',
    means: 'Nobody can put a live picture into the boxes the night before.',
  },
  'what-tonight': {
    name: 'Choose for me',
    why: 'One button, and the film begins. No more twenty minutes of looking.',
    means: 'Somebody has to guess what one person likes, a few hundred times every second.',
  },
} satisfies Record<string, Feature>);

export const featureOf = (id: string): Feature => FEATURES[id];
export const featureNames = (): string[] => CHALLENGES.map((c) => FEATURES[c.id].name);
