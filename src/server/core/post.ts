import { reddit } from '@devvit/web/server';
import { APP_TITLE } from '../../shared/app';

export const createPost = async () => {
  return await reddit.submitCustomPost({
    title: APP_TITLE,
  });
};
