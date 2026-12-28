import { Image } from './Image';
import { classColors } from './WowheadClassIcon';

const specs = {
  diabolist:
    'https://wow.zamimg.com/images/wow/TextureAtlas/live/talents-heroclass-warlock-diabolist.webp',
  hellcaller:
    'https://wow.zamimg.com/images/wow/TextureAtlas/live/talents-heroclass-warlock-hellcaller.webp',
  scalecommander:
    'https://wow.zamimg.com/images/wow/TextureAtlas/live/talents-heroclass-evoker-scalecommander.webp',
  chronowarden:
    'https://wow.zamimg.com/images/wow/TextureAtlas/live/talents-heroclass-evoker-chronowarden.webp',
  flameshaper:
    'https://wow.zamimg.com/images/wow/TextureAtlas/live/talents-heroclass-evoker-flameshaper.webp',
  'augmentation-evoker': 'classicon_evoker_augmentation',
  'devastation-evoker': 'classicon_evoker_devastation',
  'preservation-evoker': 'classicon_evoker_preservation',
  'vengeance-demon-hunter': 'ability_demonhunter_spectank',
  'devourer-demon-hunter':
    'https://wow.zamimg.com/images/wow/icons/large/classicon_demonhunter_void.jpg',
  'destruction-warlock': 'spell_shadow_rainoffire',
  'affliction-warlock': 'spell_shadow_deathcoil',
  'elemental-shaman': 'spell_nature_lightning',
  'demo-warlock': 'spell_shadow_metamorphosis',
  'bm-hunter': 'ability_hunter_bestialdiscipline',
  'subtlety-rogue': 'ability_stealth',
  'mistweaver-monk': 'spell_monk_mistweaver_spec',
  'shadow-priest': 'spell_shadow_shadowwordpain',
  'unholy-deathknight': 'spell_deathknight_unholypresence',
  'assa-rogue': 'ability_rogue_deadlybrew',
  'sub-rogue': 'ability_stealth',
  'havoc-dh': 'ability_demonhunter_specdps',
  'frost-deathknight': 'spell_deathknight_frostpresence',
  'fury-warrior': 'ability_warrior_innerrage',
  'outlaw-rogue': 'ability_rogue_waylay',
};

const colors = {
  diabolist: classColors.Warlock,
  hellcaller: classColors.Warlock,
  scalecommander: classColors.Evoker,
  chronowarden: classColors.Evoker,
  flameshaper: classColors.Evoker,
  'augmentation-evoker': classColors.Evoker,
  'devastation-evoker': classColors.Evoker,
  'preservation-evoker': classColors.Evoker,
  'vengeance-demon-hunter': classColors.DemonHunter,
  'devourer-demon-hunter': classColors.DemonHunter,
  'destruction-warlock': classColors.Warlock,
  'demo-warlock': classColors.Warlock,
  'bm-hunter': classColors.Hunter,
  'havoc-dh': classColors.DemonHunter,
  'affliction-warlock': classColors.Warlock,
  'subtlety-rogue': classColors.Rogue,
  'mistweaver-monk': classColors.Monk,
  'shadow-priest': classColors.Priest,
  'assa-rogue': classColors.Rogue,
  'sub-rogue': classColors.Rogue,
  'elemental-shaman': classColors.Shaman,
  'unholy-deathknight': classColors.DeathKnight,
  'frost-deathknight': classColors.DeathKnight,
  'fury-warrior': classColors.Warrior,
  'outlaw-rogue': classColors.Rogue,
};

export type WowheadSpecIconProps = {
  spec: keyof typeof specs;
  children: string | string[];
  plural?: boolean;
};

export function WowheadSpecIcon({ spec, children, plural }: WowheadSpecIconProps) {
  const icon = specs[spec];
  const color = colors[spec];

  const renderedIcon = (
    <Image
      src={
        icon.includes('https') ? icon : `https://wow.zamimg.com/images/wow/icons/medium/${icon}.jpg`
      }
      alt=""
      width="24"
      height="24"
      className="mt-0 mb-0 self-center"
    />
  );

  return (
    <>
      <span
        className="inline-flex items-baseline gap-2 dark:hidden"
        style={{ backgroundColor: `${color}75` }}
      >
        {renderedIcon}
        {children}
        {plural ? 's' : ''}
      </span>
      <span className="hidden items-baseline gap-2 dark:inline-flex" style={{ color }}>
        {renderedIcon}
        {children}
        {plural ? 's' : ''}
      </span>
    </>
  );
}
