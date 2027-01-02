// The story of the guided tour, told chapter by chapter: the ten microdistricts from „ა“ on, the two lakes, and a last word.
// A chapter is a list of beats; a beat is what the camera shows (scenes.js) while its lines are read out. A line is one subtitle.
// [shown|spoken]: figures are written as digits and read as words; how long a line stays goes by the words.
// Nobody has read it out yet. Once somebody has, pipeline/voice.py puts the recording in (README, "The tour").
// Where the facts come from: SOURCES. Numbers of people are our own estimate for each microdistrict.

/** Languages with a recorded voice */
export const VOICED = [];

/** Keys of public/data/sources.json for each chapter */
export const SOURCES = {
  a: ['gogishvili', 'landsat_mss', 'wikipedia_akhmeteli', 'osm'], i: ['gogishvili', 'landsat_mss', 'osm'], ii: ['landsat_mss', 'gogishvili', 'osm'], iii: ['landsat_mss', 'gogishvili', 'osm'], iiia: ['landsat_mss', 'osm'],
  iv: ['landsat_mss', 'photobuildings', 'osm'], v: ['landsat_mss', 'photobuildings', 'gogishvili', 'osm'], vi: ['landsat_mss', 'georgia_travel', 'osm'], vii: ['landsat_mss', 'gogishvili', 'osm'], viii: ['landsat_mss', 'osm'],
  small: ['gamma_lake', 'ambebi_lake'], big: ['gamma_lake', 'landsat_lake', 'ibsu_lake', 'accent_lake', '1tv_lake', 'tpost_lake', 'lab_lake', 'palitra25_lake'], end: ['geostat_2024d', 'ipn_metro'],
};

export const SCRIPT = {
  a: {
    field: {
      ka: ['გლდანის ტური აქედან იწყება, „ა“ მიკრორაიონიდან.', '[1968|ათას ცხრაას სამოცდარვა] წელია. კორპუსები ჯერ არ არის. ამ მიწას მეზობელი სოფლის, გლდანის, მცხოვრებლები ამუშავებენ.'],
      en: ['Our tour of Gldani begins here, in microdistrict A.', 'It is [1968|nineteen sixty-eight]. There are no blocks yet. People from the neighbouring village of Gldani work this land.'],
    },
    plan: {
      ka: ['[1969|ათას ცხრაას სამოცდაცხრა] წელს თბილისმა აქ ახალი უბნის მშენებლობა დაიწყო.', 'პროექტს თემურ ბოჭორიშვილი ხელმძღვანელობდა. კონკურსში რომ გაიმარჯვა, [27|ოცდაშვიდი] წლის იყო.', 'გეგმაში ორნახევარი კილომეტრის სიგრძის ღერძი იყო, მის ორივე მხარეს კი რვა მიკრორაიონი.', 'თავში ეს პატარა ნაწილი მოექცა, „ა“ მიკრორაიონი. სულ აქ [147 000|ას ორმოცდაშვიდი ათას] ადამიანს უნდა ეცხოვრა.'],
      en: ['In [1969|nineteen sixty-nine] Tbilisi began to build a new district here.', 'The design was led by Temur Bochorishvili, who won the competition at the age of [27|twenty-seven].', 'The plan was an axis two and a half kilometres long, with eight microdistricts along its two sides.', 'This small piece, microdistrict A, stood at the head of it. In all, [147,000|a hundred and forty-seven thousand] people were to live here.'],
    },
    rise: {
      ka: ['პირველი კორპუსები სამოცდაათიანი წლების დასაწყისში აშენდა.', '[1973|ათას ცხრაას სამოცდაცამეტი] წლის ივლისში თანამგზავრმა ეს ადგილი გადაიღო და „ა“ მიკრორაიონი უკვე აშენებული იყო.', 'თითოეული კორპუსის ზუსტი წელი ცნობილი არ არის, ამიტომ რუკაზე ისინი დაახლოებითი რიგით ჩნდება.'],
      en: ['The first blocks went up at the beginning of the seventies.', 'In July [1973|nineteen seventy-three] a satellite took a picture of this place, and microdistrict A was already built.', 'The exact year of each block is not known, so on this map they appear in an approximate order.'],
    },
    today: {
      ka: ['დღეს აქ [25|ოცდახუთი] საცხოვრებელი კორპუსია, უმეტესობა ცხრასართულიანი.', 'ჩვენი შეფასებით, „ა“ მიკრორაიონში დაახლოებით [4600|ოთხი ათას ექვსასი] ადამიანი ცხოვრობს.'],
      en: ['Today there are [25|twenty-five] apartment blocks here, most of them nine storeys high.', 'By our estimate, about [4,600|four thousand six hundred] people live in microdistrict A.'],
    },
    places: {
      ka: ['ფართობით პატარაა, მაგრამ მაღაზიები, სალონები, ბანკები და აფთიაქები ყველაზე მჭიდროდ სწორედ აქ არის.', 'ახლოს მეტროა, „ახმეტელის თეატრი“. სადგური [1989|ათას ცხრაას ოთხმოცდაცხრა] წელს გაიხსნა და თავიდან „გლდანი“ ერქვა.'],
      en: ['It is small, but nowhere else in Gldani do shops, salons, banks and pharmacies stand so close together.', 'The metro is near: Akhmeteli Theatre. The station opened in [1989|nineteen eighty-nine], and at first it was called Gldani.'],
    },
  },
  i: {
    start: {
      ka: ['გადავდივართ [I|პირველ] მიკრორაიონში, ღერძის აღმოსავლეთით.', 'ისიც პირველთა შორის აშენდა, სამოცდაათიანი წლების დასაწყისში.'],
      en: ['We move on to microdistrict [I|one], east of the axis.', 'It too was among the first to be built, at the beginning of the seventies.'],
    },
    rise: {
      ka: ['კორპუსებს ბეტონის დიდი პანელებისგან აწყობდნენ. პანელებს წინასწარ ასხამდნენ და მშენებლობაზე მზა კედლები მოჰქონდათ.', 'პირველი მცხოვრებლები ძველი თბილისიდან გადმოვიდნენ, დაზიანებული და დატბორილი სახლებიდან. სხვები სოფლებიდან ჩამოვიდნენ, ქარხნებში სამუშაოდ.', 'ბინას ნორმით აძლევდნენ: ცხრა კვადრატული მეტრი ერთ ადამიანზე.'],
      en: ['The blocks were put together from large concrete panels, cast in advance and brought to the site as finished walls.', 'The first residents came from old quarters of Tbilisi, from run-down and flooded homes. Others came from villages, to work in the factories.', 'Flats were given out by a norm: nine square metres for each person.'],
    },
    today: {
      ka: ['დღეს [38|ოცდათვრამეტ] კორპუსში დაახლოებით [9300|ცხრა ათას სამასი] ადამიანი ცხოვრობს.', 'ათი მიკრორაიონიდან ეს ყველაზე მწვანეა. ფართობის ნახევარზე მეტი ხეებსა და ბალახს უჭირავს.'],
      en: ['Today about [9,300|nine thousand three hundred] people live here, in [38|thirty-eight] blocks.', 'Of the ten microdistricts this is the greenest. Trees and grass cover more than half of it.'],
    },
    places: {
      ka: ['ეზოებში სკოლები და საბავშვო ბაღებია, ქუჩის პირას კი აფთიაქები, საცხობები და ტანსაცმლის მაღაზიები.'],
      en: ['There are schools and kindergartens in the yards, and pharmacies, bakeries and clothes shops along the streets.'],
    },
  },
  ii: {
    rise: {
      ka: ['ღერძის მეორე მხარეს [II|მეორე] მიკრორაიონია, იმავე წლების ნაშენი.', 'მიკრორაიონი საბჭოთა დაგეგმარების ერთეული იყო. კორპუსები ეზოებს ქმნიდა, სკოლა, ბაღი და მაღაზია კი ფეხით სავალ მანძილზე უნდა ყოფილიყო.'],
      en: ['On the other side of the axis is microdistrict [II|two], built in the same years.', 'The microdistrict was a unit of Soviet planning. Blocks formed yards, and a school, a kindergarten and a shop had to be within walking distance.'],
    },
    today: {
      ka: ['ეს აზრი დღესაც ჩანს. კორპუსიდან უახლოეს სასურსათო მაღაზიამდე ფეხით საშუალოდ [100|ას] მეტრზე ნაკლებია.', 'აქ დაახლოებით [7900|შვიდი ათას ცხრაასი] ადამიანი ცხოვრობს. კორპუსების უმეტესობა ცხრასართულიანია, ხუთი კი თექვსმეტსართულიანი.'],
      en: ['The idea still shows. From a block to the nearest grocery it is less than [100|a hundred] metres on foot on average.', 'About [7,900|seven thousand nine hundred] people live here. Most of the blocks have nine storeys, and five have sixteen.'],
    },
    places: {
      ka: ['ობიექტები უფრო ცოტაა, ვიდრე მეტროსთან: სასურსათო მაღაზიები, საჯარო სკოლები, ბანკი, ფოსტა და ცეკვის აკადემია.'],
      en: ['There is less here than by the metro: groceries, public schools, a bank, a post office and a dance academy.'],
    },
  },
  iii: {
    rise: {
      ka: ['მშენებლობა ჩრდილოეთისკენ გაგრძელდა. [III|მესამე] მიკრორაიონი [1975|ათას ცხრაას სამოცდათხუთმეტ] წელს დასავლეთის მხრიდან დაიწყეს.', 'ორიოდე წელიწადში აქ უკვე ათობით კორპუსი იდგა.'],
      en: ['Building went on to the north. Microdistrict [III|three] was begun from its western side in [1975|nineteen seventy-five].', 'Within a couple of years dozens of blocks were standing here.'],
    },
    bridge: {
      ka: ['ეს შენობა ორივე ქუჩას ხიდივით კვეთს. არქიტექტორმა ნიმუშად ფლორენციის ძველი ხიდი აიღო, პონტე ვეკიო.', 'შიგნით მაღაზიები, რესტორნები და საპარიკმახეროები უნდა ყოფილიყო, ქვეითებს კი გზა მანქანების ზემოთ უნდა გადაეკვეთათ.', 'მთელი ღერძი ასეთი უნდა ყოფილიყო, მაგრამ სამოცდაათიანებში მხოლოდ სახლები დაასრულეს.'],
      en: ['This building crosses both streets like a bridge. The architect took an old bridge in Florence as his model, the Ponte Vecchio.', 'Shops, restaurants and barbers were planned inside, and people on foot were to cross the road above the cars.', 'The whole axis was meant to be like this, but in the seventies only the homes were finished.'],
    },
    today: {
      ka: ['დღეს [III|მესამე] მიკრორაიონში [47|ორმოცდაშვიდი] საცხოვრებელი კორპუსია, ყველაზე მეტი გლდანის მიკრორაიონებს შორის.', 'დაახლოებით [13 200|ცამეტი ათას ორასი] ადამიანი ცხოვრობს.'],
      en: ['Today microdistrict [III|three] has [47|forty-seven] apartment blocks, more than any other in Gldani.', 'About [13,200|thirteen thousand two hundred] people live here.'],
    },
    places: {
      ka: ['ეზოებსა და ქუჩის პირას სკოლა, საბავშვო ბაღები, სასურსათო მაღაზიები და აფთიაქებია.'],
      en: ['In the yards and along the streets there are a school, kindergartens, groceries and pharmacies.'],
    },
  },
  iiia: {
    rise: {
      ka: ['[IIIა|მესამე ა] მიკრორაიონი ყველაზე პატარაა, რვა ჰექტარზე ნაკლები.', 'დაახლოებით [1977|ათას ცხრაას სამოცდაჩვიდმეტი] წლიდან ოთხმოციანი წლების დასაწყისამდე აშენდა. აქ სულ ცხრა კორპუსია და ცხრავე ცხრასართულიანია.'],
      en: ['Microdistrict [IIIa|three A] is the smallest, less than eight hectares.', 'It was built from about [1977|nineteen seventy-seven] to the early eighties. There are only nine blocks here, and all nine have nine storeys.'],
    },
    today: {
      ka: ['აქ დაახლოებით [3300|სამი ათას სამასი] ადამიანი ცხოვრობს. ადგილი პატარაა, მაგრამ მჭიდროდ დასახლებული.', 'საკუთარი სკოლა და ბაღი არ აქვს, არის სასურსათო მაღაზიები და სასტუმრო. დანარჩენი მეზობლად არის, [III|მესამე] მიკრორაიონში.'],
      en: ['About [3,300|three thousand three hundred] people live here. The place is small but densely settled.', 'It has no school or kindergarten of its own, only groceries and a hotel. The rest is next door, in microdistrict [III|three].'],
    },
  },
  iv: {
    clear: {
      ka: ['საიდან ვიცით, რა როდის აშენდა? სამოცდაათიან წლებში დედამიწას უკვე თანამგზავრები იღებდნენ.', '[1973|ათას ცხრაას სამოცდაცამეტი] წლის ივლისში [IV|მეოთხე] მიკრორაიონის ადგილას მშენებლობა ჯერ არ ჩანს. [1975|ათას ცხრაას სამოცდათხუთმეტი] წლის მაისში მიწა უკვე გაწმენდილია.'],
      en: ['How do we know what was built when? In the seventies satellites were already taking pictures of the Earth.', 'In July [1973|nineteen seventy-three] there is no building yet where microdistrict [IV|four] stands. By May [1975|nineteen seventy-five] the ground has been cleared.'],
    },
    rise: {
      ka: ['მალე აქ კორპუსებიც ამოვიდა. ზოგი ცხრა სართულზე გაცილებით მაღალია. თექვსმეტსართულიანი კოშკების არქიტექტორი ვახტანგ ქვიმსაძეა.'],
      en: ['Soon the blocks came up. Some are much higher than nine storeys. The sixteen-storey towers are the work of the architect Vakhtang Kvimsadze.'],
    },
    today: {
      ka: ['დღეს აქ დაახლოებით [5900|ხუთი ათას ცხრაასი] ადამიანი ცხოვრობს, [31|ოცდათერთმეტ] კორპუსში.', 'არის საბავშვო ბაღი, სასურსათო მაღაზიები, სტომატოლოგები და სასტუმრო.'],
      en: ['Today about [5,900|five thousand nine hundred] people live here, in [31|thirty-one] blocks.', 'There are a kindergarten, groceries, dentists and a hotel.'],
    },
    park: {
      ka: ['გვერდით, ორ ქუჩას შორის, ვარდების რევოლუციის პარკია, თავისი ატრაქციონებით.'],
      en: ['Next to it, between the two streets, is the Rose Revolution Park with its rides.'],
    },
  },
  v: {
    rise: {
      ka: ['[V|მეხუთე] მიკრორაიონი [1976|ათას ცხრაას სამოცდათექვსმეტ] წელს დაიწყეს.', 'ოთხმოციანებში აქ ახალი ტიპის კორპუსიც გაჩნდა, „მონოლიტი“. მის ბეტონს ქარხანაში კი არა, პირდაპირ მშენებლობაზე ასხამდნენ.'],
      en: ['Microdistrict [V|five] was begun in [1976|nineteen seventy-six].', 'In the eighties a new kind of block appeared here, the Monolith. Its concrete was poured not in a factory but right on the site.'],
    },
    loggia: {
      ka: ['[1988|ათას ცხრაას ოთხმოცდარვა] წლიდან ბინების გაფართოება ნებადართული გახდა. მცხოვრებლები კორპუსებს ლოჯიებსა და ოთახებს აშენებდნენ, ხშირად თვითონ.', 'ოთხმოცდაათიან წლებში ეზოებში გარაჟებიც მომრავლდა. ასე შეიცვალა გლდანის სახე.'],
      en: ['From [1988|nineteen eighty-eight] people were allowed to extend their flats. They added loggias and rooms to the blocks, often with their own hands.', 'In the nineties garages filled the yards as well. This is how the face of Gldani changed.'],
    },
    today: {
      ka: ['დღეს აქ დაახლოებით [11 800|თერთმეტი ათას რვაასი] ადამიანი ცხოვრობს. ჩვენი შეფასებით, ეს ყველაზე მჭიდროდ დასახლებული მიკრორაიონია.', 'აქ არის სკოლები, საბავშვო ბაღები და ახალი საცურაო აუზი.'],
      en: ['Today about [11,800|eleven thousand eight hundred] people live here. By our estimate it is the most densely settled of them all.', 'It has schools, kindergartens and a new swimming pool.'],
    },
  },
  vi: {
    rise: {
      ka: ['ქუჩის გადაღმა [VI|მეექვსე] მიკრორაიონია. [1975|ათას ცხრაას სამოცდათხუთმეტი] წლის შუაში დაიწყეს და ერთ წელიწადში უკვე მთელ ფართობზე შენდებოდა.', 'აქ ბევრი კორპუსი კუთხოვანია ან ზიგზაგისებრი და ეზოებს მკლავივით ეხვევა.'],
      en: ['Across the street is microdistrict [VI|six]. It was begun in the middle of [1975|nineteen seventy-five], and a year later the whole of it was a building site.', 'Many blocks here are bent or zigzag, and they fold round the yards like an arm.'],
    },
    park: {
      ka: ['კორპუსებს შორის გლდანის პარკია. [2008|ორი ათას რვა] წელს გაიხსნა, [2019|ორი ათას ცხრამეტ] წელს კი განახლდა.', 'დარგეს [356|სამას ორმოცდათექვსმეტი] ხე, მოაწყვეს სკეიტპარკი და ამფითეატრი.'],
      en: ['Between the blocks lies Gldani Park. It opened in [2008|two thousand and eight] and was renewed in [2019|twenty nineteen].', 'They planted [356|three hundred and fifty-six] trees and built a skate park and an amphitheatre.'],
    },
    today: {
      ka: ['[VI|მეექვსე] მიკრორაიონში დაახლოებით [10 400|ათი ათას ოთხასი] ადამიანი ცხოვრობს.', 'აქ ბევრია სასურსათო მაღაზია, არის კაფეები, აფთიაქები, სამხატვრო სტუდია და ცეკვის სახლი.'],
      en: ['About [10,400|ten thousand four hundred] people live in microdistrict [VI|six].', 'There are many groceries, and there are cafes, pharmacies, an art studio and a house of dance.'],
    },
  },
  vii: {
    rise: {
      ka: ['[VII|მეშვიდე] მიკრორაიონი [1977|ათას ცხრაას სამოცდაჩვიდმეტ] წელს დაიწყეს.', 'სამოცდაათიანი წლების ბოლოს საცხოვრებელი გლდანი თითქმის მზად იყო. ათიოდე წელიწადში აქ ორასზე მეტი კორპუსი აშენდა.'],
      en: ['Microdistrict [VII|seven] was begun in [1977|nineteen seventy-seven].', 'By the end of the seventies the homes of Gldani were almost ready. In about ten years more than two hundred blocks had been built.'],
    },
    today: {
      ka: ['ეს ყველაზე ხალხმრავალი მიკრორაიონია. დაახლოებით [14 000|თოთხმეტი ათასი] ადამიანი, [41|ორმოცდაერთი] კორპუსი.', 'ეზოებში სათამაშო მოედნები, აფთიაქები, სასურსათო მაღაზიები, სკოლა და საბავშვო ბაღია.'],
      en: ['This is the most populous microdistrict: about [14,000|fourteen thousand] people in [41|forty-one] blocks.', 'In the yards there are playgrounds, pharmacies, groceries, a school and a kindergarten.'],
    },
    fruit: {
      ka: ['მის კიდეზე, მოედნის შუაგულში, ბროწეულის ძეგლი დგას.'],
      en: ['At its edge, in the middle of a roundabout, stands the monument to the pomegranate.'],
    },
  },
  viii: {
    rise: {
      ka: ['ბოლო [VIII|მერვე] მიკრორაიონია. [1976|ათას ცხრაას სამოცდათექვსმეტ] წელს დაიწყეს, მომდევნო წლის მაისში კი უკვე მთელ ფართობზე შენდებოდა.', 'აქ ბევრი ერთსადარბაზოიანი კორპუსია. ისინი ცალ-ცალკე დგას და შუაში სივრცეს ტოვებს.'],
      en: ['The last microdistrict is [VIII|number eight]. It was begun in [1976|nineteen seventy-six], and by May of the next year the whole of it was being built.', 'Many blocks here have a single entrance. They stand apart and leave open space between them.'],
    },
    today: {
      ka: ['დღეს აქ დაახლოებით [8600|რვა ათას ექვსასი] ადამიანი ცხოვრობს, [32|ოცდათორმეტ] კორპუსში.', 'არის სკოლები, საბავშვო ბაღები, ბაზარი, ძაღლების მოედანი და ქართული ცეკვის ანსამბლი.'],
      en: ['Today about [8,600|eight thousand six hundred] people live here, in [32|thirty-two] blocks.', 'There are schools, kindergartens, a market, a dog park and a Georgian dance ensemble.'],
    },
    all: {
      ka: ['ათივე მიკრორაიონში ერთად დაახლოებით [89 000|ოთხმოცდაცხრა ათასი] ადამიანი ცხოვრობს.', 'ახლა კი ტბებთან მივდივართ.'],
      en: ['In all ten microdistricts together there live about [89,000|eighty-nine thousand] people.', 'And now we go to the lakes.'],
    },
  },
  small: {
    born: {
      ka: ['სამოცდაათიან წლებამდე პატარა ტბა არ არსებობდა. აქ მხოლოდ ღრმული იყო.', 'დიდ ტბაში მაშინ მარილს მოიპოვებდნენ და ამისთვის წყალს უშვებდნენ. წყლის ნაწილი ამ ღრმულში ჩავიდა და ახალი ტბა გაჩნდა.'],
      en: ['Before the seventies the Small Lake did not exist. There was only a hollow here.', 'In those days salt was taken from the Big Lake, and water was let out of it. Some of that water ran into this hollow, and a new lake appeared.'],
    },
    park: {
      ka: ['დღეს მისი ფართობი სამ ჰექტარნახევარს აღემატება.', '[2025|ორი ათას ოცდახუთი] წლის სექტემბერში ნაპირზე პარკი გაიხსნა. აქ არის ბილიკები, სპორტული მოედნები და ბაქანი ჩიტებზე დასაკვირვებლად.', 'პარკში თითქმის ორნახევარი ათასი მცენარე დარგეს.'],
      en: ['Today it covers a little more than three and a half hectares.', 'In September [2025|twenty twenty-five] a park opened on its shore, with paths, sports courts and a pier for watching birds.', 'Almost two and a half thousand plants were put in.'],
    },
  },
  big: {
    white: {
      ka: ['ეს დიდი ტბაა. მას თეთრ ტბასაც ეძახიან.', 'წყალი მარილიანია. როცა ტბა იკლებდა, ნაპირზე მარილის თეთრი ზოლი ჩნდებოდა.'],
      en: ['This is the Big Lake. It is also called the White Lake.', 'Its water is salty. When the lake fell, a white rim of salt appeared along the shore.'],
    },
    salt: {
      ka: ['[1980|ათას ცხრაას ოთხმოც] წელს, მარილის მოპოვების შემდეგ, ტბა მხოლოდ [13|ცამეტი] ჰექტარი იყო. ასე ჩანს თანამგზავრის სურათზე.', 'მერე წყალი დაბრუნდა. [1988|ათას ცხრაას ოთხმოცდარვა] წელს ტბამ [41|ორმოცდაერთ] ჰექტარს მიაღწია.'],
      en: ['In [1980|nineteen eighty], after the salt works, the lake was only [13|thirteen] hectares. That is what satellite pictures show.', 'Then the water came back. In [1988|nineteen eighty-eight] the lake reached [41|forty-one] hectares.'],
    },
    dry: {
      ka: ['[2010|ორი ათას ათი] წლიდან აქ შემოვლითი რკინიგზა შენდებოდა. ტბას ოთხი არხი ასაზრდოებდა და მათგან სამი გადაიჭრა.', 'ტბა შრებოდა, თევზი იხოცებოდა. [2023|ორი ათას ოცდასამ] წელს [27|ოცდაშვიდი] ჰექტარიღა დარჩა.'],
      en: ['From [2010|twenty ten] a bypass railway was built here. Four channels had fed the lake, and three of them were cut.', 'The lake was drying up and its fish were dying. In [2023|twenty twenty-three] only [27|twenty-seven] hectares were left.'],
    },
    people: {
      ka: ['მაშინ მცხოვრებლებმა საინიციატივო ჯგუფი შექმნეს. წერდნენ უწყებებს, იწვევდნენ ჟურნალისტებს, გამოდიოდნენ აქციებზე.', 'ქალაქმა კვლევა შეუკვეთა. [2024|ორი ათას ოცდაოთხი] წლის აგვისტოს ბოლოს კი ტბის შევსება დაიწყო, გვირაბიდან მოსული წყლით.'],
      en: ['Then the residents formed an initiative group. They wrote to the authorities, called in journalists and went out to protest.', 'The city ordered a study. And at the end of August [2024|twenty twenty-four] the lake began to be refilled, with water from a tunnel.'],
    },
    now: {
      ka: ['დღეს ტბას წყალი ორი გზით მოსდის: აღმოსავლეთიდან, ერთადერთი გადარჩენილი არხით, და მილით.', 'წყალში მარილმა იკლო, ტბაში ისევ თევზია და მცხოვრებლების თქმით, სუნიც აღარ არის.', 'ტბა ისევ იზრდება. [2026|ორი ათას ოცდაექვსი] წლის ზაფხულის ბოლოს მას უკვე [30|ოცდაათ] ჰექტარზე მეტი ეჭირა.'],
      en: ['Today water reaches the lake in two ways: from the east, by the only channel that survived, and through a pipe.', 'There is less salt in the water, there are fish in the lake again, and residents say that the smell is gone.', 'The lake is growing again. At the end of the summer of [2026|twenty twenty-six] it already covered more than [30|thirty] hectares.'],
    },
  },
  end: {
    all: {
      ka: ['ასე გაჩნდა ქალაქი მინდორში. ჯერ გეგმა იყო, მერე ასობით კორპუსი, მერე კი ხალხი, რომელმაც ის თავისებურად შეცვალა.', 'დღეს გლდანის რაიონში [209 000|ორას ცხრა ათასი] ადამიანი ცხოვრობს, თბილისის რაიონებს შორის სიდიდით მეორე.', 'შენდება ახალი სახლები და იგეგმება მეტროს კიდევ ერთი სადგური.', 'ტური აქ მთავრდება. ახლა რუკა თქვენია.'],
      en: ['This is how a city appeared in a field. First there was a plan, then hundreds of blocks, and then people, who changed it in their own way.', 'Today [209,000|two hundred and nine thousand] people live in Gldani district, the second largest in Tbilisi.', 'New houses are going up, and one more metro station is planned.', 'The tour ends here. Now the map is yours.'],
    },
  },
};

/** A line as it is shown, and as it is read out */
export const shown = (s) => s.replace(/\[([^|\]]+)\|[^\]]+\]/g, '$1').replace(/(\d) (?=\d{3})/g, '$1\u00a0'), spoken = (s) => s.replace(/\[[^|\]]+\|([^\]]+)\]/g, '$1');
