import type { Profile } from '../../shared/profile';
import type { CardControl } from '../card/useCard';

export type ThemeProps = {
  profile: Profile;
  /**
   * Phone layout. The board is always 512 tall; its width follows the post
   * (340–559 on phones, 560–900 on bigger screens), so themes fill 100%.
   */
  mobile: boolean;
  /** Set by the editor's preview to turn the card over and open items. */
  control?: CardControl | undefined;
};
