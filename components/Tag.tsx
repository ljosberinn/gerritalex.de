import { CustomLink } from './CustomLink';
import { slug } from 'github-slugger';

interface TagProps {
  text: string;
}

export function Tag({ text }: TagProps) {
  return (
    <CustomLink
      href={`/tags/${slug(text)}`}
      className="text-primary-700 hover:text-primary-800 dark:text-primary-500 dark:hover:text-primary-400 mr-3 text-sm font-medium tracking-wide uppercase"
    >
      {text.split(' ').join('-')}
    </CustomLink>
  );
}
