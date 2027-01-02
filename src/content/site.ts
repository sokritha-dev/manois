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
    why: 'People always ask for your prices and opening hours. One page can answer both.',
    means: 'The page is the same for everyone, so no program has to run.',
  },
  'open-the-shop': {
    name: 'Order button',
    why: 'Your aunt wants to order without calling you. Other people want this too.',
    means: 'Every order is different. Some part must receive it and work on it.',
  },
  'forgetful-server': {
    name: 'Order numbers',
    why: 'Two customers wanted the same bag. Now every order gets a number.',
    means: 'Your system must still know the number one hour later.',
  },
  'bigger-server': {
    name: 'Is it ready?',
    why: 'People came to your stall too early. Now they can check your page first.',
    means: 'They check many times, and your server must answer every time.',
  },
  'growing-line': {
    name: 'Share button',
    why: 'Customers want to tell their friends about your shop. The first person who presses the button is a food blogger.',
    means: 'One click can now bring hundreds of requests a second.',
  },
  'moving-day': {
    name: 'Your own name',
    why: 'Your old address was too long to remember. So you bought a short name.',
    means: 'Customers type the name. Some part must find the address for it.',
  },
  photos: {
    name: 'Photo gallery',
    why: 'People want to see the fruit before they pay. So your sister takes photos.',
    means: 'Photos are big files. Now 4 of 5 requests ask for a photo.',
  },
  'same-page': {
    name: 'Deal of the day',
    why: 'You want people to come back every morning. So you sell one fruit at a low price each day.',
    means: 'Everyone will read the same few pages, again and again.',
  },
  'guessed-passwords': {
    name: 'Customer accounts',
    why: 'People do not want to type their address every time. Now they can sign in, and you remember it.',
    means: 'You keep passwords and addresses. Thieves want to have them.',
  },
  'cafe-wifi': {
    name: 'Secure connection',
    why: 'The browser says "not secure" next to your name. Some customers are afraid to sign in.',
    means: 'Passwords travel over other people\'s networks. Somebody there can read them.',
  },
  'slow-checkout': {
    name: 'Online payment',
    why: 'Half of your customers do not carry cash. So you connect the shop to a bank.',
    means: 'Each order must now wait 1.5 seconds for the bank\'s computer.',
  },
  'day-and-night': {
    name: 'Lunch boxes',
    why: 'Offices want cut pineapple for lunch. So you sell lunch boxes.',
    means: 'Many people come at noon, and almost nobody comes at night.',
  },
  'month-end': {
    name: 'Office invoices',
    why: 'Offices do not want to pay every day. They get one invoice on the last day of the month.',
    means: 'Nobody opens this page for a month. Then everyone opens it in the same 10 seconds.',
  },
  'machine-dies': {
    name: 'Same-day delivery',
    why: 'Restaurants need your fruit for the evening. You promise to deliver on the same day.',
    means: 'If you stop for one hour, restaurants have no fruit. One broken machine must not stop you.',
  },
  'in-the-dark': {
    name: 'Shop status',
    why: 'Customers want to know if the shop is open. A small light on the page tells them.',
    means: 'To show the light, you must know if your shop works. Today you do not know.',
  },
  'dangerous-search': {
    name: 'Search box',
    why: 'You sell 200 kinds of fruit, and it is hard to find one. A new developer makes a search box in one afternoon.',
    means: 'Visitors can now type any text into your system.',
  },
  'friday-release': {
    name: 'Reviews',
    why: 'People trust what other customers say. Now they can give stars to your fruit.',
    means: 'Your developers change the website every day. Each change can break it.',
  },
  'database-dies': {
    name: 'Loyalty points',
    why: 'Customers get one point for each kilo. For ten points, they get a free pineapple.',
    means: 'People can accept a slow shop. But they get angry when they lose their points.',
  },
  'wrong-button': {
    name: 'Order history',
    why: 'Customers can now see their old orders, and order the same things again with one click.',
    means: 'Old orders are now important. You do not want to lose them.',
  },
  'master-key': {
    name: 'Change an order',
    why: 'Forty people in your office can now open any order and change it for a customer.',
    means: 'Each of these forty passwords opens every order. A thief needs only one.',
  },
  'friend-in-trouble': {
    name: 'Live delivery map',
    why: 'Customers always ask: "Where is my driver?" Another company can show the driver on a map.',
    means: 'Your shop now needs that company. When they are slow, you can become slow too.',
  },
  'jealous-rival': {
    name: 'Lowest price promise',
    why: 'You are big now. You promise the lowest price in town, and you write it on the front page.',
    means: 'Customers like it. Other shops do not, and one of them does something bad.',
  },
  'too-many-writes': {
    name: 'Ripeness meter',
    why: 'Your page now shows if a fruit is ready to eat. Sensors on a thousand farms send the numbers.',
    means: 'Almost every request now saves something. One database is too slow for this.',
  },
  'three-teams': {
    name: 'Order updates',
    why: 'Customers get a Telegram message when the fruit is packed, on the road, and delivered.',
    means: 'More and more teams must know about the same order.',
  },
  'leaked-key': {
    name: 'Deal for other websites',
    why: 'Other websites want to show your deal of the day. A developer writes an example for them and puts it online.',
    means: 'Your parts use one secret key to open your data. The real key is in his example.',
  },
  'flash-sale': {
    name: 'One-dollar sale',
    why: 'You buy time on television. While the advert is on, a pineapple costs $1.',
    means: 'Ten times more people than normal come in a few seconds. Then they leave again.',
  },
  'live-driver': {
    name: 'Moving map',
    why: 'Before, the map changed once a minute. Now you can see the driver move.',
    means: 'People look at the map for half an hour, and their phones ask all the time.',
  },
  'back-door': {
    name: 'Partner portal',
    why: 'Farmers and drivers get their own page. Somebody opened some extra addresses to the internet, to save time.',
    means: 'Now there is more than one way into your system.',
  },
  'ransom-note': {
    name: 'Weekly box',
    why: 'Families want fruit every Monday. They pay for three months at once.',
    means: 'If you lose the list, you do not know who paid.',
  },
  'second-city': {
    name: 'Every province',
    why: 'People in every province want your fruit. So you find drivers everywhere.',
    means: 'The whole country now needs one building full of servers. It is next to a river.',
  },
  'one-big-program': {
    name: 'Sales for farmers',
    why: 'Farmers want to know how much fruit they sold. So they get a page with their numbers.',
    means: 'This page adds up thousands of orders. It is a small piece of the big program that also takes the orders.',
  },
  'my-orders': {
    name: 'My orders',
    why: 'Customers often want the same fruit again. So they can look at their last 20 orders.',
    means: 'The orders are in your big program, and the names of the products are with another team.',
  },
  'opening-night': {
    name: 'New Year gifts',
    why: 'For Khmer New Year, people can send a gift box to anyone in the country.',
    means: 'On this day, everyone uses every part of your shop.',
  },
  'mango-expert': {
    name: 'Pineapple expert',
    why: 'Customers have many questions, but your team has one phone. An assistant on the website can help.',
    means: 'A normal request takes 40 milliseconds. Writing an answer takes 2.4 seconds.',
  },
  'made-up-price': {
    name: 'Answers with sources',
    why: 'The assistant invented a price, and people believed it. Now it must show where each answer comes from.',
    means: 'The assistant does not know your real prices.',
  },
  'first-ai-bill': {
    name: 'Two languages',
    why: 'Many people do not speak English. So the assistant now speaks Khmer too.',
    means: 'Three times more questions arrive, and you pay for every answer.',
  },
  'trick-question': {
    name: 'Where is my order?',
    why: 'Customers often ask: "Where is my order?" The assistant can now look it up.',
    means: 'The assistant can see customer data. Somebody can try to trick it.',
  },
  'own-brain': {
    name: 'Order by voice',
    why: 'Drivers and cooks cannot type while they work. Now they can say what they want.',
    means: 'Your orders need an AI company on the other side of the world.',
  },
};

Object.assign(FEATURES, {
  'price-copier': {
    name: 'Prices to compare',
    why: 'A big website shows the cheapest fruit in town. You want to be on it, to get new customers.',
    means: 'A program from that website reads your prices again and again.',
  },
  'lunch-bell': {
    name: 'Office orders',
    why: 'Offices order together at noon. One person orders for everybody.',
    means: 'All these orders arrive in the same few seconds.',
  },
  'slow-thinker': {
    name: 'Talk to the expert',
    why: 'Customers like the assistant. They have long talks with it.',
    means: 'A long talk uses a place on a server for a long time.',
  },
  'card-gift': {
    name: 'Your own signature',
    why: 'Customers want to give their card to somebody else. Now they can sign for it with their phone.',
    means: 'Some part must check the signature before the card moves.',
  },
  'club-card': {
    name: 'Club card',
    why: 'Shops in five countries want one card that works everywhere.',
    means: 'Nobody owns the list of cards. Your server must learn to read it.',
  },
  'slow-pages': {
    name: 'Give a card away',
    why: 'The card is yours, so you can give it to your sister. One click, and it is hers.',
    means: 'Every gift must be saved on the shared list, and that takes time.',
  },
  'network-fees': {
    name: 'A card in every box',
    why: 'You put a new club card in every box of fruit. Children collect them.',
    means: 'Each card is one more change on the shared list, and you pay for each change.',
  },
  'card-search': {
    name: 'Partner shops',
    why: '4,000 bakeries and hotels give a small gift to every member. They check the card first.',
    means: 'The shared list is safe, but it is slow to search.',
  },
  'open-vault': {
    name: 'Fruit for schools',
    why: 'Members give a little money, and it buys fruit for schools. Everybody can see where the money goes.',
    means: 'A program keeps the money. Everybody can read this program and look for mistakes.',
  },
  'film-by-post': {
    name: 'Send me the disc',
    why: 'People choose a film on your page, and the postman brings the disc.',
    means: 'Each disc can be in only one house. Your system must know which one.',
  },
  'press-play': {
    name: 'Watch now',
    why: 'A disc needs two days to arrive. Now people can start a film at once.',
    means: 'You send a page once. But you send a film in many pieces, for two hours, to every viewer.',
  },
  'three-dark-days': {
    name: 'Where is my disc?',
    why: 'People wait for their disc. Now they can see on your page where it is.',
    means: 'The answer is in one database. All your other data is there too.',
  },
  'many-small': {
    name: 'Go on watching',
    why: 'People fall asleep during a film. The next evening, the film starts at the same place.',
    means: 'Every phone tells your server again and again where it is in the film.',
  },
  'the-monkey': {
    name: 'Open without a break',
    why: 'Your page now shows how many days your website has worked without a problem.',
    means: 'Now everybody can see when you have a problem.',
  },
  'the-long-list': {
    name: 'What you watched',
    why: 'Viewers can now see a list of every film that they watched.',
    means: 'The list gets longer every evening, and nobody deletes anything.',
  },
  'next-door': {
    name: 'Sharp pictures (HD)',
    why: 'People have big televisions now. So your films get a sharper picture (HD).',
    means: 'A sharp picture has many more pieces, and everybody watches in the evening.',
  },
  'sick-star': {
    name: 'Stars',
    why: 'People want to know if a film is good. Now they can see the stars.',
    means: 'A small service counts the stars, and your page asks it every time.',
  },
  'christmas-eve': {
    name: 'Films for the family',
    why: 'Families are at home for the holidays. You show films that all of them like.',
    means: 'This is the busiest evening of the year, and most of your team is at home.',
  },
  'same-front-page': {
    name: 'Rows made for you',
    why: 'Every viewer sees different rows of films, with things that they like.',
    means: 'One page for everybody was easy. Now you make a different page for each of 13 million people.',
  },
  'mad-television': {
    name: 'On every screen',
    why: 'People watch on phones, on game consoles, and on many different televisions.',
    means: 'Other companies write the software for these televisions. Some of it has mistakes.',
  },
  'which-part': {
    name: 'Is it only me?',
    why: 'When a film stops, people ask: "Is it only me?" Now your page tells them if everything works.',
    means: 'To tell them, you must know it yourself.',
  },
  'one-film-many-sizes': {
    name: 'Choose the picture',
    why: 'Viewers can choose a small, a normal or a very sharp picture.',
    means: 'Every film must be ready in many sizes before people watch it.',
  },
  'every-press': {
    name: 'The five most loved',
    why: 'People like to see what others watch. Now you show the five most loved films.',
    means: 'To count them, your system must know about every press of a button.',
  },
  'the-big-fight': {
    name: 'A live show',
    why: 'Many people want to watch sport live, at the same time.',
    means: 'You cannot put a live picture into the boxes the night before.',
  },
  'what-tonight': {
    name: 'Choose for me',
    why: 'One button chooses a film for you. You do not need to look for 20 minutes.',
    means: 'Some part must guess what each person likes, hundreds of times every second.',
  },
  'one-school': {
    name: 'Your own page',
    why: 'Each student gets a page: a name, a photo, and what they like. Others can look at it.',
    means: 'In the evening, a whole university looks at these pages.',
  },
  'many-schools': {
    name: 'Write on my page',
    why: 'Friends can write something on your page. Everybody at your school can read it.',
    means: 'People now write as much as they read. All of it must be saved.',
  },
  'same-profiles': {
    name: 'Popular today',
    why: 'Your website shows which profiles many people looked at today.',
    means: 'Now even more people open the same few pages.',
  },
  'first-photos': {
    name: 'Photo albums',
    why: 'People can put all photos of a party on their page. There is no limit.',
    means: 'A photo is a hundred times bigger than a text, and people live in many cities.',
  },
  'friends-news': {
    name: 'What is new?',
    why: 'One page shows what all your friends wrote. You do not have to visit each of them.',
    means: 'Everybody gets a different page, and each one is made of many small pieces.',
  },
  'open-door': {
    name: 'Everybody may join',
    why: 'You do not need to be a student any more. If you are 13 or older, you can join.',
    means: 'Three times more people come, and they stay all day.',
  },
  'say-hello': {
    name: 'Chat',
    why: 'You can see which friends are here now, and write to them.',
    means: 'A message must arrive at once. Nobody wants to press "refresh".',
  },
  'photo-mountain': {
    name: 'Three years ago today',
    why: 'Your website shows people a photo from the same day, some years ago. They love it.',
    means: 'Now people open old photos too, and not only the popular new ones.',
  },
  'the-repair': {
    name: 'Everything works',
    why: 'A small sign at the bottom of the page tells people that everything works.',
    means: 'Your servers have a helper that repairs wrong values. Nobody ever tested it on a bad day.',
  },
  'the-star': {
    name: 'Follow a star',
    why: 'People can follow singers and football players, and read what they write.',
    means: 'You have 200 friends. A star has two million followers.',
  },
  'friend-map': {
    name: 'Do you know them?',
    why: 'Your website shows people that your friends know. Maybe you know them too.',
    means: 'The answer is not in a list. It is in the lines between people.',
  },
  'all-at-once': {
    name: 'Everybody is talking about',
    why: 'You show the three things that most people talk about today.',
    means: 'Now everybody wants to read the same few things, at the same moment.',
  },
  'far-away': {
    name: 'In your language',
    why: 'Your website speaks many languages now. People on every continent use it.',
    means: 'For half of them, your servers are on the other side of the world.',
  },
  'fake-people': {
    name: 'Is this really you?',
    why: 'Pages of well-known people get a sign. It shows that this is really them.',
    means: 'If people need such a sign, then some of the others are not real.',
  },
  'what-first': {
    name: 'Best friends first',
    why: 'The most important news of the day comes first, and the rest comes later.',
    means: 'Some part must guess what is important for each person, again and again.',
  },
  'lost-name': {
    name: 'I am safe',
    why: 'After a storm or a flood, people can press one button to tell their family that they are safe.',
    means: 'Now people need you on their worst day. You may never disappear.',
  },
  'press-the-button': {
    name: 'Bring me home',
    why: 'One button instead of a phone call. Your uncle can keep both hands on the motorbike.',
    means: 'A button is only a promise. Something must happen when people press it.',
  },
  'lost-notebook': {
    name: 'Your ride has a number',
    why: 'The driver says a number, so that people do not get on the wrong motorbike.',
    means: 'Your system must remember who has which number, whatever happens.',
  },
  'moving-dots': {
    name: 'Motorbikes on the map',
    why: 'People see small motorbikes on a map, and how they move.',
    means: 'Each dot is a phone that says "I am here", again and again, all day.',
  },
  'same-driver': {
    name: 'This is your driver',
    why: 'You see the name and the face of your driver, before he comes.',
    means: 'You promise this one driver to this one person.',
  },
  'the-rain': {
    name: 'A raincoat for you',
    why: 'When it rains, every driver has a second raincoat with him.',
    means: 'Now people also want to ride when it rains, and all of them at four o\'clock.',
  },
  'price-of-rain': {
    name: 'The price before you go',
    why: 'People see the price before they press the button. No talking about money in the rain.',
    means: 'Now a program decides the price, and it can change every minute.',
  },
  'paid-twice': {
    name: 'Pay in the app',
    why: 'Nobody needs small money any more. The bank does it.',
    means: 'The bank is far away, and you cannot see what happens there.',
  },
  'slow-friday': {
    name: 'Get off and go',
    why: 'You get off, say thank you, and walk away. The payment happens without you.',
    means: 'A helper machine talks to the bank now. It only has a few hands.',
  },
  'every-trip': {
    name: 'All my rides',
    why: 'People can see every ride that they ever took. And they can ask for a lost umbrella.',
    means: 'You may never delete a ride. The list only gets longer.',
  },
  'lights-out': {
    name: 'In sixty cities',
    why: 'You can use the same app in sixty cities. Press the button, and somebody comes.',
    means: 'In one of these cities, it is always the busiest hour. You have no quiet time any more.',
  },
  'are-you-there': {
    name: 'He is at the red light',
    why: 'You see in every second where your driver is, and why he does not move.',
    means: 'Everybody who waits looks at the screen, and wants to know it now.',
  },
  midnight: {
    name: 'Home after the party',
    why: 'Before New Year\'s Eve, you tell people: "Drink what you like. We drive."',
    means: 'You just invited millions of people for the same minute.',
  },
  'too-many-dots': {
    name: 'Motorbike, tuk-tuk or car',
    why: 'Three people do not fit on one motorbike. Now they can choose.',
    means: 'Now you have many more drivers, and most of them are in the same few places.',
  },
  'ghost-rides': {
    name: 'A bonus for good drivers',
    why: 'Drivers who do many rides in one week get some money extra.',
    means: 'You now pay for a number. Some people will try to make this number bigger.',
  },
  'how-long': {
    name: 'Home at 17:42',
    why: 'People see the time when they will be at home, before they press the button.',
    means: 'When you are wrong, dinner is cold. And you must answer for everybody, all the time.',
  },
  'first-letter': {
    name: 'Write to your grandmother',
    why: 'You write a line, press "Send", and she can read it on her phone. It costs nothing.',
    means: 'A letter has to find a phone, and nobody knows where this phone is.',
  },
  'phone-was-off': {
    name: 'It waits for her phone',
    why: 'You see that your letter waits, when the other phone is off.',
    means: 'You now say "do not worry" to people. So nothing may get lost.',
  },
  'ring-ring': {
    name: 'It rings',
    why: 'The phone rings when a letter comes. You can also make a chat quiet.',
    means: 'You must reach a phone while your app is closed.',
  },
  'who-is-here': {
    name: 'Your friends are already here',
    why: 'A new person sees at once which friends use the app too.',
    means: 'Each new person sends you a whole phone book, and wants an answer.',
  },
  'anything-new': {
    name: 'She is writing',
    why: 'You see that the other one is here, and that she is writing at this moment.',
    means: 'News must now be on the other phone in less than a second.',
  },
  'in-the-lift': {
    name: 'One tick, two ticks',
    why: 'One tick: we have your letter. Two ticks: the other phone has it.',
    means: 'Now everybody can see if you tell the truth.',
  },
  'wrong-order': {
    name: 'Answer this letter',
    why: 'You can choose one letter and answer exactly this one.',
    means: 'An answer makes no sense when it comes before the question.',
  },
  'baby-photo': {
    name: 'Send a photo',
    why: 'One tap, and the whole family sees the baby.',
    means: 'People now send much more than words.',
  },
  'sixty-uncles': {
    name: 'A chat for the whole family',
    why: 'One chat for sixty people. Everybody sees what everybody writes.',
    means: 'One letter goes in, and sixty come out.',
  },
  'million-lines': {
    name: 'Also on your old phone',
    why: 'The app works on old phones with buttons, and it is always on.',
    means: 'Millions of phones stay connected, day and night.',
  },
  'burning-room': {
    name: 'Your letters wait for 30 days',
    why: 'Go to the mountains for a month. Your letters are here when you come back.',
    means: 'Now many more letters lie in your house, and for a long time.',
  },
  'all-come-back': {
    name: 'You are connected',
    why: 'A small green light shows that the app has a connection. It finds it again by itself.',
    means: 'Millions of apps now look for you, all the time, without any person.',
  },
  'big-channel': {
    name: 'One writes, everybody reads',
    why: 'A channel is for people who have something to say to very many others.',
    means: 'Some people have more readers than a newspaper.',
  },
  'nobody-reads': {
    name: 'Only you two can read this',
    why: 'A small lock at the top of each chat.',
    means: 'You make a promise that you also must keep against your own people.',
  },
  'the-rumour': {
    name: 'Send on a letter',
    why: 'One tap, and you give a letter to somebody else, without writing it again.',
    means: 'Words can now travel faster than people can think.',
  },
  'the-prince': {
    name: 'Block and report',
    why: 'You can stop a person who writes to you, and tell us about him.',
    means: 'Criminals know now where all the grandmothers are.',
  },
} satisfies Record<string, Feature>);

export const featureOf = (id: string): Feature => FEATURES[id];
export const featureNames = (): string[] => CHALLENGES.map((c) => FEATURES[c.id].name);
