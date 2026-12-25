// The interviews and press items that were hard-coded on the old Media page. They are shown until
// Ramya saves her own list in the admin area (or press "Start from the current list" there).
const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
const thumb = (id) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

export const DEFAULT_MEDIA = [
  { id: 'yt-umt11vicofk', type: 'interview', title: 'Stories reduce anxiety and calm the mind', source: 'Ananda Vikatan interview', url: yt('umt11vICOFk'), thumb: thumb('umt11vICOFk'), description: 'This long-form interview provides context for selected pull-quotes used across the site.', date: '', tags: [] },
  { id: 'yt-mjntcequuly', type: 'talk', title: 'Avalum Naanum launch & Aranganodu Pozhudhugal introduction', source: 'Shruti TV Literature', url: yt('mJntCeQUULY'), thumb: thumb('mJntCeQUULY'), description: 'Book-launch coverage from February 2026, including the Aranganodu Pozhudhugal introduction.', date: '2026-02-01', tags: [] },
  { id: 'yt-s1on1ef3ebk', type: 'interview', title: 'A rare storyteller of 1,000+ stories', source: 'Maalaimalar', url: yt('s1ON1EF3eBk'), thumb: thumb('s1ON1EF3eBk'), description: 'A public profile / interview centred on her storytelling work.', date: '', tags: [] },
  { id: 'yt-4apbl-xak-g', type: 'video', title: 'Asadu · La Sa Ra · Under the Tree', source: 'VK Records', url: yt('4APbl-xak-g'), thumb: thumb('4APbl-xak-g'), description: 'A literary storytelling video explicitly credited to Ramya Vasudevan / Under the Tree.', date: '', tags: [] },
  { id: 'yt-obvmvtw76jk', type: 'video', title: 'Temples of India · Srirangam · Episode 01', source: 'VK Records', url: yt('ObVMVTW76Jk'), thumb: thumb('ObVMVTW76Jk'), description: 'A spiritual series about Srirangam, narrated by Ramya Vasudevan.', date: '', tags: [] },
  { id: 'yt-f5hqst6toj', type: 'video', title: 'Kurukshetram · Day 11', source: 'VK Records', url: yt('f5hQst6TOJY'), thumb: thumb('f5hQst6TOJY'), description: 'Part of the documented Kurukshetra spiritual series.', date: '', tags: [] },
  { id: 'press-thendral', type: 'press', title: '1,600-story profile', source: 'Thendral · Apr 2024', url: 'https://www.tamilonline.com/thendral/article.aspx?aid=15505', thumb: '', description: 'Early life, reading, the 2019 origin story, libraries, narration style and Siruvani recognition.', date: '2024-04-01', tags: [] },
  { id: 'press-dinamalar', type: 'press', title: '“Every story is a seed”', source: 'Dinamalar · May 2025', url: 'https://www.dinamalar.com/weekly/virunthinar-paguthi/every-story-is-a-seed-amazing-storyteller-ramya-vasudevan/3921513', thumb: '', description: 'Daily schedule, 2,100+ story milestone, books, libraries and the ad-free philosophy.', date: '2025-05-03', tags: [] },
  { id: 'press-jeyamohan', type: 'press', title: 'Writer / storyteller profile', source: 'Jeyamohan.in · Jun 2026', url: 'https://www.jeyamohan.in/233286/', thumb: '', description: 'A brief author profile describing her as a Tamil writer, storyteller and children’s-book author.', date: '2026-06-01', tags: [] },
];

export const MEDIA_LABELS = {
  interview: 'Interview',
  speech: 'Speech',
  talk: 'Talk / event',
  podcast: 'Podcast',
  press: 'Press',
  video: 'Video',
};
