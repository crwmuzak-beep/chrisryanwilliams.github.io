/* ===== EVERYTHING WRITTEN ON THE SITE (except the show list, which is in shows.js) =====
   Edit the words between the quotes. Leave the punctuation around them alone. */
var SITE = window.SITE || {};
Object.assign(SITE, {
  name: "Chris Ryan Williams",
  email: "invitecrw@gmail.com",
  pressKit: "https://s.disco.ac/pvwjgkvdtvmt",
  openingVideo: "3SW4U8RRF30",             // YouTube ID of the opening video ("" = photo only)
  photoCredits: "Photos: Beer Vanhoutte, Jojo Smith and Sydney Mieko King.",
  social: [
    {label: "Instagram", url: "https://www.instagram.com/chris_ryanwilliams/"},
    {label: "YouTube", url: "https://www.youtube.com/@Chris_RyanWilliams"},
    {label: "Bandcamp", url: "https://chriswilliamstpt.bandcamp.com"}
  ],

  /* ---------- MAILING LIST ----------
     formUrl = the signup form's address from the mailing list service. Until it is filled in, the form tells people it isn't connected. */
  mailingList: {
    title: "Join the mailing list.",
    text: "Be the first to know about new releases and shows.",
    formUrl: "",
    emailField: "email_address"
  },

  /* ---------- HOME: the statement ---------- */
  statement: "Chris Ryan Williams plays the trumpet as a source of resonance, texture and space.",
  statementMore: [
    "He came up through jazz and works in electroacoustic music. Alone on stage, he runs the horn through pedals and synthesizers, stretching a single breath into something the size of a room."
  ],
  statementQuote: {text: "He is the definition of ‘ancient to the future’ on his instrument.", by: "Melvin Gibbs"},
  ownWords: {text: "This electronic journey had to go way out there just to come back to the instrument.",
             by: "Chris Ryan Williams in Kaput Mag",
             url: "https://kaput-mag.com/stories_en/chris-ryan-williams-im-a-relatively-introverted-person-leaving-my-house-to-get-on-the-bus-or-the-train-and-just-being-there-is-a-shared-experience-that-i-dont-take-for/"},

  /* ---------- HOME: Odu ---------- */
  odu: {
    honors: ["Pitchfork: 8.0", "NPR: Best New Albums"],   // set large
    text: "His debut LP joins three horns and glacial synthesizers in a slow descent into an imagined cave. It was recorded live at Roulette in Brooklyn with Kalia Vandever on trombone and Patrick Shiroishi on saxophone, and came out on AKP Recordings in 2025.",
    url: "https://chriswilliamstpt.bandcamp.com/album/odu-vibration-ii",
    player: "1780442095",
    quotes: [   // from the press kit, word for word: {text: "...", by: "...", url: "..."}
      {text: "Odu: Vibration II is Williams’ strongest statement as a composer to date—an expansive and enveloping longform fusion of ambient atmospheres, otherworldly soundscaping, and some of the cleanest, purest tones that brass and reeds can produce.",
       by: "Pitchfork", url: "https://pitchfork.com/reviews/albums/chris-williams-odu-vibration-ii/"}
    ]
  },

  /* ---------- HOME: recognition, kept to the strongest few ---------- */
  current: "Inaugural Contemporary Music Candidate, New England Conservatory",   // set large
  currentUrl: "https://necmusic.edu/the-college/professional-programs/institute-for-concert-artists/",
  recognition: "He has performed at Carnegie Hall, MoMA PS1, Walt Disney Concert Hall, The Royal Danish Playhouse, Performa, Roulette and the Venice Architecture Biennale, with commissions from the International Contemporary Ensemble, the American Composers Forum and MATA Festival.",

  /* ---------- DISCOGRAPHY ---------- */
  music: [
    {title: "Odu: Vibration II", year: "2025", by: "Chris Ryan Williams", note: "AKP Recordings. With Kalia Vandever and Patrick Shiroishi.", url: "https://chriswilliamstpt.bandcamp.com/album/odu-vibration-ii", player: "1780442095"},
    {title: "Enthalpy", year: "2026", by: "Ka Baird & Chris Ryan Williams", note: "Outside Time.", url: "https://kabaird.bandcamp.com/album/enthalpy", player: "2085506027"},
    {title: "STARK PHENOMENA", year: "2025", by: "HxH", note: "OFNOT. Duo with Lester St. Louis.", url: "https://hxhexpanse.bandcamp.com/album/stark-phenomena", player: "295639005"},
  ],
  musicWith: [
    {title: "Root Systems", year: "2025", by: "History Dog", note: "Otherly Love. With Shara Lunon, Luke Stewart and Lesley Mok.", url: "https://historydog.bandcamp.com/album/root-systems", player: "2006391568"},
    {title: "Live", year: "2022", by: "Chris Williams Quintet", note: "cow: Music / Astral Spirits. With Patrick Shiroishi, Joshua White, Eric Revis and Guillermo Brown.", url: "https://chriswilliamstpt.bandcamp.com/album/live", player: "416137709"}
  ],

  /* ---------- VIDEO ---------- */
  video: [
    {title: "Solo at Winter Tea", note: "Video by Harsh Alurkar. Recording by Mike Clemow.",
     embed: "https://www.youtube-nocookie.com/embed/3SW4U8RRF30", url: "https://www.youtube.com/watch?v=3SW4U8RRF30", site: "YouTube"},
    /* Off the page until there is a working link: Vimeo returns "not found" for this one (checked 2026-12-28).
    {title: "Kumiko Moment I", note: "“A study on expanded trumpet.” Filmed and edited by Laura Sofía Pérez.",
     embed: "https://player.vimeo.com/video/1117768772", url: "https://vimeo.com/1117768772", site: "Vimeo"}, */
    {title: "Vibration Trio at Long Play Festival", note: "Roulette, Brooklyn, May 1, 2026.",
     embed: "https://www.youtube-nocookie.com/embed/IWTghKgMKKY?start=600", url: "https://www.youtube.com/watch?v=IWTghKgMKKY&t=600s", site: "YouTube"},
    {title: "Odu: Vibration II, premiere", note: "Roulette, Brooklyn, April 16, 2024. With Kalia Vandever and Patrick Shiroishi.",
     embed: "https://www.youtube-nocookie.com/embed/4eXqFWTMJFc", url: "https://www.youtube.com/watch?v=4eXqFWTMJFc", site: "YouTube"}
  ],

  /* ---------- PRESS ---------- */
  press: [
    {head: "On Odu: Vibration II", items: [
      {outlet: "Pitchfork", text: "Album review by Philip Sherburne, 8.0", year: "2025", url: "https://pitchfork.com/reviews/albums/chris-williams-odu-vibration-ii/"},
      {outlet: "NPR", text: "The best new albums out Sept. 26", year: "2025", url: "https://www.npr.org/2025/09/26/nx-s1-5553535/the-best-new-albums-doja-cat-mariah-carey-robert-plant"},
      {outlet: "I Care If You Listen", text: "A Masterful Exploration of Texture vs Sound", year: "2025", url: "https://icareifyoulisten.com/2025/09/chris-williams-odu-vibration-ii-is-a-masterful-exploration-of-texture-vs-sound/"},
      {outlet: "Pitchfork", text: "15 New Albums You Should Listen to Now", year: "2025", url: "https://pitchfork.com/news/15-new-albums-you-should-listen-to-now-geese-young-thug"},
      {outlet: "Bandcamp Daily", text: "Best experimental music of September", year: "2025", url: "https://daily.bandcamp.com/best-experimental/the-best-experimental-music-on-bandcamp-september-2025"},
      {outlet: "Spectrum Culture", text: "Album review by Reed Jackson", year: "2025", url: "https://spectrumculture.com/2025/11/12/chris-williams-odu-vibration-ii-review/"},
      {outlet: "Dada Strain", text: "Album review by Piotr Orlov", year: "2025", url: "https://dadastrain.substack.com/p/new-dada-music_september-2025"},
      {outlet: "Night After Night", text: "Steve Smith’s pick of the week’s new records", year: "2025", url: "https://nightafternight.substack.com/p/for-the-record-sept-26-2025"},
      {outlet: "Dark Forces Swing", text: "Hank Shteamer’s best jazz of 2025", year: "2025", url: "https://darkforcesswing.substack.com/p/best-of-2025-jazz-on-record"},
      {outlet: "Foxy Digitalis", text: "A 2025 look back", year: "2025", url: "https://foxydigitalis.zone/2025/12/18/music-that-mattered-when-nothing-else-made-sense-a-2025-look-back/"},
      {outlet: "The Wire", text: "Hybrid Vigour, an essay by Stewart Smith on Odu and HxH", year: "2025", url: "https://thewire.co.uk/in-writing/essays/hybrid-vigour"},
      {outlet: "Treble", text: "11 great experimental albums from winter 2026", year: "2026", url: "https://www.treblezine.com/11-great-experimental-albums-from-winter-2026/"},
      {outlet: "In Sheeps Clothing", text: "Odu expands in new performance footage", year: "2026", url: "https://insheepsclothinghifi.com/chris-williams-odu-vibration-ii-expands-in-new-performance-footage/"}
    ]},
    {head: "Interviews and profiles", items: [
      {outlet: "Kaput Mag", text: "Interview by Thomas Venker", year: "2026", url: "https://kaput-mag.com/stories_en/chris-ryan-williams-im-a-relatively-introverted-person-leaving-my-house-to-get-on-the-bus-or-the-train-and-just-being-there-is-a-shared-experience-that-i-dont-take-for/"},
      {outlet: "One Jazz", text: "The Interchange: Chris Ryan Williams Special", year: "2026", url: "https://www.onejazz.net/listen-again/paul-bennun-presents-the-interchange-chris-ryan-williams-special-8-september-2026/"},
      {outlet: "Orlando Weekly", text: "Exploring the summits and depths of sonic possibility", year: "2026", url: "https://www.orlandoweekly.com/news/jazz-musician-chris-ryan-williams-explores-the-summits-and-depths-of-sonic-possibility/"},
      {outlet: "15 Questions", text: "Chris Ryan Williams shares his creative process", year: "2025", url: "https://15questions.net/interview/chris-ryan-williams-shares-his-creative-process/page-1/"},
      {outlet: "Foxy Digitalis", text: "Songs of Our Lives podcast", year: "2025", url: "https://foxydigitalis.zone/2025/09/30/songs-of-our-lives-104-chris-williams"},
      {outlet: "National Sawdust", text: "At the Edge of Two Worlds", year: "2023", url: "https://www.nationalsawdust.org/articles/at-the-edge-of-two-worlds-chris-williams"},
      {outlet: "TAK Editions", text: "Podcast conversation", year: "2023", url: "https://ar.player.fm/series/tak-editions-podcast/ep-032-chris-williams"}
    ]},
    {head: "On Enthalpy, with Ka Baird", items: [
      {outlet: "SPIN", text: "Breathe the Pressure", year: "2026", url: "https://www.spinmagazine.com/2026/09/ka-baird-and-chris-ryan-williams-breathe-the-pressure/"},
      {outlet: "The Brooklyn Rail", text: "In conversation with MV Carbon", year: "2026", url: "https://brooklynrail.org/2026/11/music/ka-baird-chris-ryan-williams-with-mv-carbon/"},
      {outlet: "The Wire", text: "Review by Yaz Lancaster, issue 512", year: "2026", url: "https://www.thewire.co.uk/issues/512"},
      {outlet: "The Tonearm", text: "Through the Fractal Smog", year: "2026", url: "https://www.thetonearm.com/ka-baird-and-chris-ryan-williams-through-the-fractal-smog/"},
      {outlet: "In Sheeps Clothing", text: "Secret Weapon", year: "2026", url: "https://insheepsclothinghifi.com/secret-weapon-ka-baird-and-chris-ryan-williams-on-finding-an-unfamiliar-sound/"},
      {outlet: "Yellow Green Red", text: "Album review by Matt Korvette", year: "2026", url: "https://yellowgreenred.substack.com/p/yellow-green-red-reviews-mid-december"}
    ]},
    {head: "Earlier", items: [
      {outlet: "Bandcamp Daily", text: "Best experimental music of 2025: HxH, STARK PHENOMENA", year: "2025", url: "https://daily.bandcamp.com/best-of-2025/the-best-experimental-music-of-2025"},
      {outlet: "Pioneer Works", text: "Machine Jazz: Piotr Orlov with HxH", year: "2023", url: "https://pioneerworks.org/broadcast/piotr-orlov-hxh-chris-williams-lester-st-louis"},
      {outlet: "The Quietus", text: "Peter Margasak on Live", year: "2022", url: "https://thequietus.com/?p=32122"},
      {outlet: "Jazz Right Now", text: "Review of Live", year: "2022", url: "https://www.jazzrightnow.com/review-chris-williams-quintet-live/"}
    ]}
  ],

  /* ---------- PROJECTS ---------- */
  projects: [
    {head: "Vibration Trio", text: "The ensemble behind Odu: Vibration II, with Kalia Vandever and Patrick Shiroishi."},
    {head: "HxH", text: "Ongoing duo with cellist Lester St. Louis.", url: "https://hxhexpanse.bandcamp.com/album/stark-phenomena"},
    {head: "Ka Baird & Chris Ryan Williams", text: "Flute, trumpet and electronics. Their LP Enthalpy came out in 2026.", url: "https://kabaird.bandcamp.com/album/enthalpy"},
    {head: "Commissions", text: "International Contemporary Ensemble. American Composers Forum (ACF CREATE, 2023). MATA Festival (2022). Pan Afrikan Peoples Arkestra. WasteLAnd."},
    {head: "Residencies", text: "Bemis Center for Contemporary Arts (2025). Pioneer Works (2023). Kennedy Center, The REACH, with FoundSoundNation (2022). Goethe-Institut, virtual partner (2021)."},
    {head: "Fellowships and grants", text: "Harvestworks Technology Immersion Program (2024). Hermitage Artist Retreat (2024). NYFA City Artist Corps (2021). Foundation for Contemporary Arts (2019)."},
    {head: "Has worked with", text: "Ralph Lemon, Eyvind Kang, Patrick Shiroishi, Bennie Maupin, Nicole Mitchell, Imani Dennison, Wendy Eisenberg, Luke Stewart, Pink Siifu, Marjani Forte-Saunders."}
  ],

  /* ---------- ABOUT ---------- */
  about: [
    "Chris Ryan Williams is a trumpeter and composer based in Brooklyn, New York. He came up through jazz and works in electroacoustic music, using pedals, synthesizers and the resonance of a space to extend what the trumpet can hold.",
    "His debut LP, Odu: Vibration II (AKP Recordings, 2025), reimagines a journey through Plato’s Cave. It was praised by Pitchfork and named one of NPR’s Best New Albums. In The Quietus, Peter Margasak described his earlier release Live as “dazzling collaged pieces that ricochet between improvised passages and written material.”",
    "Williams has performed across the U.S. and Europe, including at MoMA PS1, Carnegie Hall, the Performa Biennial, Walt Disney Concert Hall, The Royal Danish Playhouse, Roulette, National Sawdust and the Venice Architecture Biennale. He is the Inaugural Contemporary Music Candidate for the Artist Diploma at New England Conservatory.",
    "He holds an MFA in Composer/Performer from California Institute of the Arts and a BFA in Jazz Performance from the University of Nevada, Reno. He has taught and lectured at CalArts, The New School, Longy School of Music of Bard College, UC Irvine, Stanford University, Brooklyn College and Pioneer Works, and is a facilitator with OneBeat."
  ]
});
