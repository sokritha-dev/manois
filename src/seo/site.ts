import { CHALLENGES } from '../content/challenges';
import { GLOSSARY } from '../content/glossary';

export const NAME = 'Manois';
export const GITHUB = 'https://github.com/sokritha-dev/manois';
export const WORDS_PATH = 'system-design-words/';

export const HOME = {
  title: 'Manois: learn system design by playing a game',
  about: `Own a pineapple stall and build the system behind its website: servers, caches, queues, security and AI. A free system design game with ${CHALLENGES.length} chapters and live traffic.`,
};
export const WORDS = {
  title: 'System design words and parts, explained in simple English',
  about: `What is a load balancer, a cache or a message queue? Every part of a modern system and ${GLOSSARY.length} technical words, each explained in one or two easy sentences.`,
};

const FREE = { '@type': 'Offer', price: '0', priceCurrency: 'USD' };

/** The same facts again, in the form that search engines read. */
export const homeFacts = (site: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${site}/#site`, name: NAME, alternateName: 'Manois system design playground', url: `${site}/`, inLanguage: 'en' },
    {
      '@type': ['WebApplication', 'LearningResource'], '@id': `${site}/#app`, name: NAME, url: `${site}/`, description: HOME.about, image: `${site}/og.png`,
      applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Needs JavaScript', isAccessibleForFree: true, offers: FREE, inLanguage: 'en', sameAs: GITHUB,
      learningResourceType: 'Game', teaches: ['System design', 'Load balancing', 'Caching', 'Message queues', 'Database replication and sharding', 'Autoscaling', 'Web security'],
      isPartOf: { '@id': `${site}/#site` },
    },
  ],
});
export const wordsFacts = (site: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'DefinedTermSet', name: WORDS.title, description: WORDS.about, url: `${site}/${WORDS_PATH}`, inLanguage: 'en',
      hasDefinedTerm: GLOSSARY.map(([name, description]) => ({ '@type': 'DefinedTerm', name, description })),
    },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: NAME, item: `${site}/` }, { '@type': 'ListItem', position: 2, name: 'System design words', item: `${site}/${WORDS_PATH}` }] },
  ],
});
