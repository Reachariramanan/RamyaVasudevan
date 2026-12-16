import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import { ExtLink, APPLE_PODCASTS, UNDER_THE_TREE } from '../components/ExtLink.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

const VIDEOS = [
  ['umt11vICOFk', 'Ananda Vikatan interview', 'Stories reduce anxiety and calm the mind', 'This long-form interview provides context for selected pull-quotes used across the site.'],
  ['mJntCeQUULY', 'Shruti TV Literature', 'Avalum Naanum launch & Aranganodu Pozhudhugal introduction', 'Book-launch coverage from February 2026, including the Aranganodu Pozhudhugal introduction.'],
  ['s1ON1EF3eBk', 'Maalaimalar', 'A rare storyteller of 1,000+ stories', 'A public profile / interview centred on her storytelling work.'],
  ['4APbl-xak-g', 'VK Records', 'Asadu · La Sa Ra · Under the Tree', 'A literary storytelling video explicitly credited to Ramya Vasudevan / Under the Tree.'],
  ['ObVMVTW76Jk', 'VK Records', 'Temples of India · Srirangam · Episode 01', 'A spiritual series about Srirangam, narrated by Ramya Vasudevan.'],
  ['f5hQst6TOJY', 'VK Records', 'Kurukshetram · Day 11', 'Part of the documented Kurukshetra spiritual series.'],
];

const PRESS = [
  ['Thendral · Apr 2024', '1,600-story profile', 'Early life, reading, the 2019 origin story, libraries, narration style and Siruvani recognition.', 'https://www.tamilonline.com/thendral/article.aspx?aid=15505'],
  ['Dinamalar · May 2025', '“Every story is a seed”', 'Daily schedule, 2,100+ story milestone, books, libraries and the ad-free philosophy.', 'https://www.dinamalar.com/weekly/virunthinar-paguthi/every-story-is-a-seed-amazing-storyteller-ramya-vasudevan/3921513'],
  ['Jeyamohan.in · Jun 2026', 'Writer / storyteller profile', 'A brief author profile describing her as a Tamil writer, storyteller and children’s-book author.', 'https://www.jeyamohan.in/233286/'],
];

export default function Media() {
  usePageMeta({
    title: 'Listen & Watch — Ramya Vasudevan',
    description: 'YouTube, podcast, press and media links for Ramya Vasudevan.',
  });

  return (
    <>
      <PageHero
        eyebrow="Video · podcast · press"
        title={<>Let the archive <em>speak.</em></>}
        lede="A media page works best when it feels playable at a glance: real YouTube thumbnails, direct listening links, press cards and short context notes instead of a wall of URLs."
        actions={<><ExtLink className="button button-primary" href={APPLE_PODCASTS}>Listen on Apple Podcasts ↗</ExtLink><ExtLink className="button" href={UNDER_THE_TREE}>Under the Tree website ↗</ExtLink></>}
        note="YouTube cards below use official public video links discovered during this build."
        image="/assets/images/oil-pastel-speech-at-the-podium.webp"
        imageAlt="Painterly portrait of Ramya Vasudevan"
      />

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">Watch</p><h2>Selected video doorway.</h2></div>
          <p>Video thumbnails are pulled from YouTube by video ID when the page is online, so the site feels current without bundling copies of third-party thumbnails.</p>
        </div>
        <div className="media-grid">
          {VIDEOS.map(([id, tag, title, text]) => (
            <article className="media-card" key={id}>
              <div className="media-thumb">
                <img loading="lazy" src={`https://img.youtube.com/vi/${id}/hqdefault.jpg`} alt={`YouTube thumbnail for ${title}`} />
                <span className="play">▶</span>
              </div>
              <div className="media-body">
                <span className="tag">{tag}</span>
                <h3>{title}</h3>
                <p>{text}</p>
                <ExtLink href={`https://www.youtube.com/watch?v=${id}`}>Watch on YouTube ↗</ExtLink>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">Listen</p><h2>Podcast & series.</h2></div>
          <p>The ongoing feed is still active in 2026 and is the most useful single link for visitors who want to start listening immediately.</p>
        </div>
        <div className="card-grid">
          <article className="card"><span className="tag">Apple Podcasts</span><h3>Tamil Short Stories — Under the Tree</h3><p>Apple Podcasts lists the show as updated daily, active 2020–2026, with more than two thousand indexed episodes.</p><ExtLink className="arrow" href={APPLE_PODCASTS}>Open feed ↗</ExtLink></article>
          <article className="card"><span className="tag">Official website</span><h3>Under the Tree</h3><p>The official site carries recent episodes, older series, an About page, donation information and embedded listening links.</p><ExtLink className="arrow" href={UNDER_THE_TREE}>Visit site ↗</ExtLink></article>
          <article className="card"><span className="tag">Episode map</span><h3>Temples · Lalitha · Ramana · stories</h3><p>Current podcast indexing shows a mixture of Tamil short fiction, spiritual series, book summaries and temple / Divyadesam episodes.</p><Link className="arrow" to="/under-the-tree">See the content map ↗</Link></article>
        </div>
      </section>

      <section className="section shell">
        <div className="section-head">
          <div><p className="section-kicker">Read / press</p><h2>Profiles, interviews & public records.</h2></div>
          <p>These are the core web sources visitors can use to go deeper without turning the main pages into footnote-heavy research documents.</p>
        </div>
        <div className="media-grid">
          {PRESS.map(([tag, title, text, href]) => (
            <article className="media-card" key={href}>
              <div className="media-body">
                <span className="tag">{tag}</span>
                <h3>{title}</h3>
                <p>{text}</p>
                <ExtLink href={href}>Read ↗</ExtLink>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
