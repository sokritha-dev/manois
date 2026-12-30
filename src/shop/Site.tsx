import type { TaleId } from '../content/challenges';
import { Album } from './Album';
import { Cinema } from './Cinema';
import { Letters } from './Letters';
import { Shop, type Weather } from './Shop';
import { Taxi } from './Taxi';

export interface SiteProps { name: string; chapter: number; /** Point out the newest feature. */ show?: boolean; weather?: Weather }

/** The website of the company in this story. */
export const Site = ({ tale, ...props }: SiteProps & { tale: TaleId }) => (tale === 'netkon' ? <Cinema {...props} /> : tale === 'friendbook' ? <Album {...props} /> : tale === 'dopme' ? <Taxi {...props} /> : tale === 'letterbox' ? <Letters {...props} /> : <Shop {...props} />);
