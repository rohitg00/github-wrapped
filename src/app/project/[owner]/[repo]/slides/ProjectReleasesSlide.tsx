import { useMemo } from "react";
import { Scene } from "@/components/CellField";
import { cellLabel, pathScene } from "@/components/scenes";
import { Figure, Headline, count, plural } from "@/components/story";
import { spread } from "@/lib/cell-field";
import type { ProjectData } from "../page";

const day = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const LIMIT = 40;

export default function ProjectReleasesSlide({ data }: { data: ProjectData }) {
  const { countInYear, assetDownloadsForYearReleases: downloads, releases } = data.releases;
  const total = Math.max(countInYear, releases.length);
  const spec = useMemo(() => {
    const known = [...releases].sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
    const drawn = Math.min(LIMIT, total);
    return pathScene(cells => spread(drawn, cells.length), (cell, step) => {
      const release = known[step - Math.max(0, drawn - known.length)];
      if (!release) return { text: "", sub: "", label: "Stable release" };
      const date = release.publishedAt ? day.format(new Date(release.publishedAt)) : "";
      return { text: release.tagName, sub: date, label: `${release.name || release.tagName}${date && `, ${date}`}` || cellLabel(cell) };
    }, true);
  }, [releases, total]);
  if (!total) {
    return (
      <>
        <div className="head"><Headline text={`No stable releases in ${data.year}`} /></div>
        <Scene spec={spec} />
        <div className="foot"><p className="lede">Alpha, beta, RC and other pre-releases are not counted.</p></div>
      </>
    );
  }
  return (
    <>
      <div className="head"><Figure value={total}>stable {total === 1 ? "release" : "releases"} in {data.year}</Figure></div>
      <Scene spec={spec} />
      <div className="foot">
        <ul className="rows figures">
          {releases.slice(0, 3).map(release => (
            <li key={release.tagName}>
              <span><strong>{release.name || release.tagName}</strong>{release.publishedAt && `, ${day.format(new Date(release.publishedAt))}`}</span>
              {release.downloads > 0 && <span>{plural(release.downloads, "download")}</span>}
            </li>
          ))}
        </ul>
        <p className="note">
          One large square per release, oldest first{total > LIMIT ? `, up to ${LIMIT}` : ""}. {downloads > 0 ? `${count(downloads)} lifetime downloads of the files attached to these releases.` : "No downloads recorded for files attached to these releases."} Package registries are not counted.
        </p>
      </div>
    </>
  );
}
