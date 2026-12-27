// Words of the tour's own interface, in both languages. The story itself is in script.js.
export const WORDS = {
  ka: {
    name: 'გლდანის ტური', open: 'გლდანის ტური', sub: 'ათი მიკრორაიონი და ორი ტბა, 1968 წლიდან დღემდე', from: 'იწყება „ა“ მიკრორაიონიდან', min: (n) => `${n} წუთი`, start: 'დაწყება', mute: 'ხმის გარეშე', wait: 'იტვირთება',
    play: 'გაგრძელება', pause: 'შეჩერება', prev: 'წინა თავი', next: 'შემდეგი თავი', sound: ['ხმის ჩართვა', 'ხმის გამორთვა'], close: 'ტურის დახურვა', src: 'წყაროები', again: 'თავიდან', map: 'რუკაზე დაბრუნება', held: 'ტური შეჩერებულია. რუკა თავისუფალია.', noSound: 'ხმა ვერ ჩაიტვირთა. ტური ტექსტით გრძელდება.', lang: 'English',
    md: 'მიკრორაიონი', small: 'პატარა ტბა', big: 'დიდი ტბა', end: 'გლდანი', born: '1970-იანები', today: 'დღეს', ha: 'ჰა',
    blocks: 'კორპუსი დგას', flats: 'ბინა', people: 'მცხოვრები', est: 'ჩვენი შეფასება, ±15 %', floors: 'კორპუსები სართულების მიხედვით', places: 'ობიექტი რუკაზე', plan: ['კმ, უბნის ღერძი', 'მიკრორაიონი და „ა“', 'ადამიანისთვის'], ten: 'ათი მიკრორაიონი', all: ['მცხოვრები', 'საცხოვრებელი კორპუსი', 'ობიექტი რუკაზე'], district: 'გლდანის რაიონის მცხოვრები', census: '2024 წლის აღწერა', grew: 'ზრდა 2014 წლის შემდეგ', plants: 'მცენარე პარკში', sat: 'თანამგზავრის სურათებით',
    marks: { metro: 'მეტრო „ახმეტელის თეატრი“', theatre: 'ახმეტელის თეატრი', bridge: 'შენობა-ხიდი', rides: 'ვარდების რევოლუციის პარკი', pool: 'საცურაო აუზი', park: 'გლდანის პარკი', fruit: 'ბროწეულის ძეგლი', rail: 'შემოვლითი რკინიგზა', mouth: 'არხი', pipe: 'მილი გვირაბიდან' },
  },
  en: {
    name: 'Tour of Gldani', open: 'Tour of Gldani', sub: 'Ten microdistricts and two lakes, from 1968 to today', from: 'Starts in microdistrict A', min: (n) => `${n} minutes`, start: 'Start', mute: 'Without sound', wait: 'Loading',
    play: 'Continue', pause: 'Pause', prev: 'Previous chapter', next: 'Next chapter', sound: ['Turn sound on', 'Turn sound off'], close: 'Close the tour', src: 'Sources', again: 'Start again', map: 'Back to the map', held: 'The tour is paused. The map is yours to move.', noSound: 'The sound did not load. The tour goes on with text.', lang: 'ქართული',
    md: 'microdistrict', small: 'Small Lake', big: 'Big Lake', end: 'Gldani', born: '1970s', today: 'Today', ha: 'ha',
    blocks: 'blocks standing', flats: 'flats', people: 'people', est: 'our estimate, ±15 %', floors: 'Blocks by number of floors', places: 'places on the map', plan: ['km, the axis of the district', 'microdistricts and A', 'people planned for'], ten: 'Ten microdistricts', all: ['people', 'apartment blocks', 'places on the map'], district: 'people in Gldani district', census: 'census of 2024', grew: 'growth since 2014', plants: 'plants in the park', sat: 'from satellite pictures',
    marks: { metro: 'Akhmeteli Theatre metro', theatre: 'Akhmeteli Theatre', bridge: 'The bridge building', rides: 'Rose Revolution Park', pool: 'Swimming pool', park: 'Gldani Park', fruit: 'Pomegranate monument', rail: 'Bypass railway', mouth: 'Channel', pipe: 'Pipe from the tunnel' },
  },
};
/** Single spots with a name: [x, y, icon, colour, metres above the ground] */
export const SPOTS = { metro: [-71, -1412, 'metro', '#c8202b', 5], theatre: [-313, -1451, 'mic', '#8a5fa8', 22], bridge: [-38, -373, 'walk', '#b9541f', 21], rides: [-11, -120, 'star', '#b9541f', 9], pool: [247, 122, 'drop', '#2f7fb8', 13], park: [-128, 135, 'park', '#2f7d46', 6], fruit: [370, 689, 'star', '#b8323a', 9], rail: [-20, 2190, 'metro', '#c8502f', 3], mouth: [430, 1690, 'drop', '#2f7fb8', 2], pipe: [0, 0, 'plug', '#17877b', 2] };
