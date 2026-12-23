import type { Profile } from '../../shared/profile';

export type ThemeProps = {
  profile: Profile;
  /**
   * Phone layout. The board is always 512 tall; its width follows the post
   * (340–559 on phones, 560–900 on bigger screens), so themes fill 100%.
   */
  mobile: boolean;
};
