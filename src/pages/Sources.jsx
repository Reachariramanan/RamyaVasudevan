import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import { ExtLink, APPLE_PODCASTS, UNDER_THE_TREE } from '../components/ExtLink.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

const SOURCES = [
  ['Under the Tree — official site', 'About, current episodes and the project’s public positioning.', UNDER_THE_TREE],
  ['Apple Podcasts — Tamil Short Stories — Under the Tree', 'Current feed status, years active and indexed episode count.', APPLE_PODCASTS],
  ['Thendral / TamilOnline — Apr 2024', 'Long-form profile at the 1,600+ story milestone.', 'https://www.tamilonline.com/thendral/article.aspx?aid=15505'],
  ['Dinamalar — 3 May 2025', 'Interview / profile covering schedule, story count, books, libraries and ad-free philosophy.', 'https://www.dinamalar.com/weekly/virunthinar-paguthi/every-story-is-a-seed-amazing-storyteller-ramya-vasudevan/3921513'],
  ['Sevalaya — Jul 2025', 'Digital Audio Library inauguration and 2,500-story donation.', 'https://sevalaya.org/news/digital-audio-library-inaugurated-at-sevalaya-2400-students-elders-differently-abled-and-villagers-to-benefit/'],
  ['Holy Cross College — Prominent Alumnae', 'Institutional education / career evidence.', 'https://hcctrichy.ac.in/img/Prominent%20Alumnae.pdf'],
  ['G.A.M.E. — profile', 'Professional history: Doordarshan, education, events, consulting, enterprises and CSR.', 'https://alterthegame.in/about/view/25'],
  ['Zero Degree — Aranganodu Pozhudhugal', 'Publisher product page.', 'https://www.zerodegreepublishing.com/products/aranganodu-pozhudhugal-%E0%AE%85%E0%AE%B0%E0%AE%99%E0%AF%8D%E0%AE%95%E0%AE%A9%E0%AF%8B%E0%AE%9F%E0%AF%81-%E0%AE%AA%E0%AF%8A%E0%AE%B4%E0%AF%81%E0%AE%A4%E0%AF%81%E0%AE%95%E0%AE%B3%E0%AF%8D-ramya-vasudevan-%E0%AE%B0%E0%AE%AE%E0%AF%8D%E0%AE%AF%E0%AE%BE-%E0%AE%B5%E0%AE%BE%E0%AE%9A%E0%AF%81%E0%AE%A4%E0%AF%87%E0%AE%B5%E0%AE%A9%E0%AF%8D'],
  ['Zero Degree — Suki', 'Publisher product page for the 2026 children’s book.', 'https://www.zerodegreepublishing.com/products/suki'],
  ['Yaavarum — Avalum Naanum bundle', 'Publisher page for the two-part work.', 'https://yaavarum.com/products/avalumnaanumbundle'],
  ['Navina Virutcham — Endrendrum Anbudan', 'Launch of the periodical series in Aug 2025.', 'https://daily.navinavirutcham.in/?p=30056'],
  ['Dinakaran — Endrendrum Anbudan, 2026', 'Example showing the series continuing into 2026.', 'https://m.dinakaran.com/article/News_Detail/10156247'],
  ['Asha Chennai — Jul 2022 minutes', 'Children’s education / Tamil retelling discussion.', 'https://chennai.ashanet.org/wp-content/uploads/sites/38/2022/08/Chapters-MeetingMinutesforAshaChennaion3rd_10thJuly2022.pdf'],
  ['Ananda Vikatan YouTube', 'Interview used alongside the interview transcript for short pull-quotes.', 'https://www.youtube.com/watch?v=umt11vICOFk'],
  ['Shruti TV Literature YouTube', '2026 book-launch / introduction event.', 'https://www.youtube.com/watch?v=mJntCeQUULY'],
];

export default function Sources() {
  usePageMeta({
    title: 'Sources & Notes — Ramya Vasudevan',
    description: 'Selected public references and editorial notes supporting Ramya Vasudevan’s biography, books, Under the Tree and documented milestones.',
  });

  return (
    <>
      <PageHero
        eyebrow="Research trail"
        title={<>Sources, notes & <em>publication hygiene.</em></>}
        lede="The visible site is designed to feel light. This page keeps the provenance underneath it — especially useful because story counts, audience measures and some institutional details change over time."
        actions={<><Link className="button button-primary" to="/">Return to the site</Link><Link className="button" to="/books">Open the books page</Link></>}
        note="Where sources differ, the discrepancy is preserved rather than silently resolved."
        image="/assets/images/pastel-study-with-sherlock-holmes.webp"
        imageAlt="Painterly portrait of Ramya Vasudevan"
      />

      <section className="section shell">
        <div className="split">
          <div>
            <p className="section-kicker">Editorial rules used</p>
            <h2>How this site handles changing or conflicting information.</h2>
            <ul>
              <li>Story counts are shown as dated milestones, not one timeless number.</li>
              <li>Audience, reach, streams and donated-story counts are not summed together.</li>
              <li>Library locations are presented as multiple reported access points.</li>
              <li>Siruvani appreciation, Sevalaya memento and Paavai award are labelled differently.</li>
              <li><i>Endrendrum Anbudan</i> is treated as an ongoing series in line with the dossier’s recommendation.</li>
              <li>Current professional-profile items are not presented as independently audited employment records.</li>
            </ul>
          </div>
          <aside className="paper-note">
            <h3>Editorial approach</h3>
            <p>Dates, metrics and recognitions are kept source-specific. Publisher pages, institutional records and public interviews are preferred for claims that may change over time.</p>
          </aside>
        </div>
      </section>

      <section className="section shell">
        <p className="section-kicker">Source register</p>
        <h2>Selected public references.</h2>
        <div className="source-list">
          <div className="source-item">
            <b>Consolidated research dossier</b>
            <p>Primary content map for biography, chronology, books, awards, impact, media and source-quality notes.</p>
            <span>Research file used to structure this site.</span>
          </div>
          {SOURCES.map(([title, text, href]) => (
            <div className="source-item" key={title}>
              <b>{title}</b>
              <p>{text}</p>
              <ExtLink href={href}>Open source ↗</ExtLink>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
