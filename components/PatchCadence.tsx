import clsx from 'clsx';
import { Fragment, type ReactNode } from 'react';
import data from '../prebuild/release-cadence.json' with { type: 'json' };
import { TableWrapper } from './TableWrapper';

const DAY_MS = 86_400_000;
// Release dates are US Tuesdays; realms come back from maintenance around 7am PT.
const LIVE_AT_UTC_MS = 15 * 3_600_000;

const EXPANSIONS: Record<number, string> = {
  7: 'Legion',
  8: 'Battle for Azeroth',
  9: 'Shadowlands',
  10: 'Dragonflight',
  11: 'The War Within',
  12: 'Midnight',
  13: 'The Last Titan',
};

// The page is statically rendered, so "live" is relative to the last build.
const buildTime = new Date();

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

type Release = {
  patch: string;
  name: string | null;
  major: number;
  minor: number;
  point: number;
  date: Date;
  estimated: boolean;
  announcement: Date | null;
  url: string | null;
};

type ReleaseWithIntervals = Release & {
  weeksSincePrevious: number | null;
  weeksSinceLastMinor: number | null;
  leadDays: number | null;
};

function daysBetween(from: Date, to: Date) {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

function weeksBetween(from: Date, to: Date) {
  return Math.round(daysBetween(from, to) / 7);
}

function toIsoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

const parsed: Release[] = data.toReversed().map((entry) => {
  const [major, minor, point = 0] = entry.patch.split('.').map(Number);
  const estimated = entry.releaseDate.startsWith('?');

  return {
    patch: entry.patch,
    name: entry.name,
    major,
    minor,
    point,
    date: new Date(estimated ? entry.releaseDate.slice(1) : entry.releaseDate),
    estimated,
    announcement: entry.announcementDate ? new Date(entry.announcementDate) : null,
    url: entry.url,
  };
});

function firstOfMinor(major: number, minor: number) {
  return parsed.find((other) => other.major === major && other.minor === minor);
}

const releases: ReleaseWithIntervals[] = parsed.map((release, index) => {
  const previous = parsed[index - 1];
  // Measured between the first releases of each minor, since pre-patches aren't always x.0.0 (7.0.3, 8.0.1, 9.0.1).
  const previousMinor =
    release.minor > 0 && firstOfMinor(release.major, release.minor) === release
      ? firstOfMinor(release.major, release.minor - 1)
      : undefined;

  return {
    ...release,
    weeksSincePrevious: previous ? weeksBetween(previous.date, release.date) : null,
    weeksSinceLastMinor: previousMinor ? weeksBetween(previousMinor.date, release.date) : null,
    leadDays: release.announcement ? daysBetween(release.announcement, release.date) : null,
  };
});

function isLive(release: Release) {
  return release.date.getTime() + LIVE_AT_UTC_MS <= buildTime.getTime();
}

const live = releases.findLast((release) => !release.estimated && isLive(release));

const newestFirstByExpansion = Map.groupBy(releases.toReversed(), (release) => release.major);

function ReleaseDate({ release }: { release: Release }) {
  return (
    <time dateTime={toIsoDate(release.date)}>
      {release.estimated && '~'}
      {dateFormat.format(release.date)}
    </time>
  );
}

function Notice({ release, announcement }: { release: ReleaseWithIntervals; announcement: Date }) {
  const lead = (
    <time dateTime={toIsoDate(announcement)} title={`Announced ${dateFormat.format(announcement)}`}>
      {release.leadDays}d notice
    </time>
  );

  if (release.url) {
    return (
      <a
        href={release.url}
        target="_blank"
        rel="noopener noreferrer"
        className="not-prose hover:underline"
      >
        {lead}
      </a>
    );
  }

  return lead;
}

// Prose zeroes the outer cell padding, which leaves striped rows flush with their text.
const edgePadding = '*:first:ps-2 *:last:pe-2';

function Secondary({ children }: { children: ReactNode }) {
  return <span className="block text-xs text-gray-500 dark:text-gray-400">{children}</span>;
}

function ReleaseRow({ release, striped }: { release: ReleaseWithIntervals; striped: boolean }) {
  return (
    <tr
      className={clsx(
        edgePadding,
        // The child selector outranks prose's cell padding, which a plain `*:py-*` would tie with.
        'border-b-0 [&>td]:py-1 [&>td]:leading-snug',
        release === live
          ? 'bg-primary-500/10 *:first:shadow-[inset_3px_0_0_var(--color-primary-500)]'
          : striped && 'bg-gray-50 dark:bg-gray-900',
        release.estimated && 'text-gray-500 italic dark:text-gray-400'
      )}
    >
      <td>
        <span className="whitespace-nowrap">
          <a
            href={`https://warcraft.wiki.gg/wiki/Patch_${release.patch}`}
            target="_blank"
            rel="noopener noreferrer"
            className={clsx(
              'no-underline hover:underline',
              // Opts out of prose's link colour so estimates take the row's muted text colour.
              release.estimated && 'not-prose',
              release.point === 0 && 'font-bold'
            )}
          >
            {release.patch}
          </a>
          {release === live && (
            <span className="bg-primary-500 ml-2 rounded px-1.5 py-0.5 text-xs font-normal text-white not-italic">
              live
            </span>
          )}
        </span>
        {/* Always present, so unnamed and unannounced patches keep the same row height. */}
        <Secondary>{release.name ?? ' '}</Secondary>
      </td>

      <td className="tabular-nums">
        <span className="whitespace-nowrap">
          <ReleaseDate release={release} />
        </span>
        {release.announcement && (
          <Secondary>
            <Notice release={release} announcement={release.announcement} />
          </Secondary>
        )}
      </td>

      <td className="text-right tabular-nums">
        {release.weeksSincePrevious !== null && `${release.weeksSincePrevious}w`}
      </td>
    </tr>
  );
}

export function PatchCadence() {
  return (
    <TableWrapper>
      <caption className="text-left text-xs text-gray-500 dark:text-gray-400">
        ~ estimated release date
      </caption>
      <thead>
        <tr className={edgePadding}>
          <th>Patch</th>
          <th>Released</th>
          <th className="text-right">Gap</th>
        </tr>
      </thead>

      {[...newestFirstByExpansion].map(([major, expansion]) => (
        <tbody key={major} className="group">
          <tr className={clsx(edgePadding, 'border-b-gray-400 dark:border-b-gray-500')}>
            <th
              colSpan={3}
              scope="colgroup"
              className="pt-8 pb-1.5 text-left text-lg font-bold group-first-of-type:pt-3"
            >
              {EXPANSIONS[major] ?? 'Unknown'}{' '}
              <span className="font-normal text-gray-500 dark:text-gray-400">{major}.x</span>
            </th>
          </tr>

          {[...Map.groupBy(expansion, (release) => release.minor)].map(([minor, cycle]) => {
            const start = cycle[cycle.length - 1];

            return (
              <Fragment key={minor}>
                <tr className={edgePadding}>
                  <th
                    colSpan={3}
                    scope="colgroup"
                    className="pt-3 pb-1 text-left text-xs font-normal text-gray-500 dark:text-gray-400"
                  >
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      {major}.{minor}
                    </span>
                    {start.weeksSinceLastMinor !== null && (
                      <>
                        {' | '}
                        {start.estimated && '~'}
                        {start.weeksSinceLastMinor}w after {major}.{minor - 1}
                      </>
                    )}
                  </th>
                </tr>

                {cycle.map((release) => (
                  <ReleaseRow
                    key={release.patch}
                    release={release}
                    striped={expansion.indexOf(release) % 2 === 1}
                  />
                ))}
              </Fragment>
            );
          })}
        </tbody>
      ))}
    </TableWrapper>
  );
}
