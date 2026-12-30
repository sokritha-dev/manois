import type { TaleId } from '../content/challenges';
import { Album } from './Album';
import { Cinema } from './Cinema';
import { Shop, type Weather } from './Shop';

export interface SiteProps { name: string; chapter: number; /** Point out the newest feature. */ show?: boolean; weather?: Weather }

/** The website of the company in this story. */
export const Site = ({ tale, ...props }: SiteProps & { tale: TaleId }) => (tale === 'netkon' ? <Cinema {...props} /> : tale === 'friendbook' ? <Album {...props} /> : <Shop {...props} />);
