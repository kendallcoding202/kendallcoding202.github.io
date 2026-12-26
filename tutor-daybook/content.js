/* Tutor Daybook: everything to read, spell, write and say.
 *
 * The passages, word lists and writing starters were written for this app.
 * The skills lists are a plain-words starting point, not an official curriculum.
 * The Cook Islands Māori cards are copied from the Ministry for Pacific Peoples'
 * "A brief guide to using the Cook Islands Māori language", 2026.
 */
(function (root) {
  'use strict';

  const BANDS = ['Years 1–2', 'Years 3–4', 'Years 5–6', 'Years 7–8', 'Years 9–10', 'Years 11–13'];

  // Skills with no question maker: the tutor ticks these from what they see.
  const READING = [
    ['Knows the sound each letter makes', 'Blends sounds to read short words', 'Reads common words on sight', 'Points to each word while reading', 'Tells you what happened in the story'],
    ['Reads longer words by breaking them up', 'Stops at full stops and commas', 'Reads aloud smoothly', 'Finds the answer in the text', 'Guesses a new word from the words around it'],
    ['Finds the main idea', 'Works out what the writer does not say', 'Tells fact from opinion', 'Uses headings, pictures and captions', 'Retells a text in their own words'],
    ['Backs up an answer with words from the text', 'Sees how a writer makes you feel something', 'Compares two texts', 'Handles science and history texts'],
    ['Explains a writer’s purpose and audience', 'Names language features and what they do', 'Judges how strong an argument is', 'Keeps going with a long, hard text'],
    ['Reads notices, forms and emails accurately', 'Spots bias and missing information', 'Pulls ideas together from several texts', 'Reads exam questions for what they really ask'],
  ];
  const WRITING = [
    ['Holds a pencil comfortably', 'Forms letters the right way round', 'Leaves spaces between words', 'Writes a sentence with a capital and full stop'],
    ['Writes several sentences on one idea', 'Uses question marks and speech marks', 'Uses joining words such as because and so', 'Spells common words'],
    ['Plans before writing', 'Writes in paragraphs', 'Uses commas and apostrophes', 'Picks strong verbs and exact nouns', 'Checks and fixes their own work'],
    ['Gives reasons and examples', 'Links one paragraph to the next', 'Changes tone for the reader', 'Mixes long and short sentences'],
    ['Writes a clear argument', 'Uses quotes as evidence', 'Writes an introduction and conclusion', 'Edits for grammar and flow'],
    ['Writes a formal letter or email', 'Plans an essay against the clock', 'Answers exactly what was asked', 'Uses sources fairly'],
  ];

  const WORDS = [
    'the and you that was for are with his they have this from what said she her one all there when can your which their will about out many then them these some would like into time look two more go see no way could my first been who its now find long down day did get come made may part'.split(' '),
    'because friend every people again always before family morning island water school teacher write know knew right night light eight laugh enough thought bought caught through though walked running happy happily until carry carried different another animal father mother brother sister Saturday Wednesday February'.split(' '),
    'beautiful believe business calendar caught century certain circle complete continue decide describe disappear early earth exercise famous favourite forward guard guess heard heart height history imagine important increase interest knowledge library material medicine minute natural neighbour ocean opposite ordinary particular'.split(' '),
    'accident achieve ancient apparent appreciate argument athlete available average awkward bargain bruise category cemetery committee communicate community competition conscience convenience criticise curiosity definite desperate determined develop dictionary disastrous embarrass environment equipment especially exaggerate excellent existence explanation familiar foreign'.split(' '),
    'accommodate acquire analyse atmosphere audience beginning catastrophe commentary conclusion consequence contemporary controversy correspondence dialogue dilemma dissolve emphasise evidence exaggeration factual fascinate hypothesis illustrate independence interpret metaphor narrative necessary occurrence opinion parallel perspective persuade phenomenon possession questionnaire'.split(' '),
    'ambiguous assessment attribute bias coherent collaborate comprehensive concise contradict credible criteria deduce differentiate discrepancy effectively evaluate explicit government guarantee implicit inevitable infer justify legitimate maintenance objective permanent plausible preceding privilege procedure pronunciation recommendation referendum relevant separate significant subsequent substantial sufficient'.split(' '),
  ];

  const READ = [
    { id: 'hen', band: 0, title: 'The hen and the mango', text: [
      'A red hen sat by a tree. A mango fell. Bump!',
      'The hen ran. Then she looked back. The mango was soft and sweet.',
      'Peck, peck, peck! The hen ate it all up. Now she sits by the tree every day. She looks up and waits.'],
      ask: [['What colour is the hen?', 'Red'], ['Why did the hen run?', 'The mango fell and gave her a fright'], ['What is she waiting for at the end?', 'Another mango to fall']] },
    { id: 'rain', band: 0, title: 'Rain on the roof', text: [
      'Mana is in bed. Tap, tap, tap. “What is that?” he says.',
      'It is rain on the roof. Tap, tap, tap. It gets loud! Mana puts his head under the sheet.',
      'Then Nana comes in. “It is only rain,” she says. “The taro will like it.” Mana smiles and goes to sleep.'],
      ask: [['Where is Mana?', 'In bed'], ['What makes the tapping sound?', 'Rain on the roof'], ['How does Mana feel when the rain gets loud? How can you tell?', 'Scared. He puts his head under the sheet']] },
    { id: 'jandal', band: 1, title: 'The missing jandal', text: [
      'Ina had one jandal. The other one was gone.',
      '“I left them both on the step,” she told her brother. She looked under the house. She looked behind the water tank. She even looked in the washing basket.',
      'Then she saw some marks in the sand. They were small and round, and they went all the way to the hibiscus hedge. Ina followed them on her tiptoes.',
      'Behind the hedge lay a brown puppy. It had a very guilty face and a very chewed jandal.',
      '“Well,” said Ina, “at least now we know who you are.” She took off her other jandal and sat down beside him.'],
      ask: [['Name two places Ina looked.', 'Any two of: under the house, behind the water tank, in the washing basket'], ['What made the marks in the sand?', 'The puppy’s paws'], ['What does “guilty” mean here?', 'Looking as if it knows it did something wrong'], ['Is Ina angry at the end? How do you know?', 'No. She sits down beside the puppy']] },
    { id: 'market', band: 1, title: 'Saturday at the market', text: [
      'Moana gets up when it is still dark. On Saturdays she helps Aunty at the market.',
      'First they load the truck with pawpaws, limes and bunches of bananas. Then they drive to town and set up the table. Moana’s job is to write the prices on cards.',
      'By eight o’clock there are people everywhere. A man wants six limes. A visitor asks how to tell if a pawpaw is ripe. “Press it gently,” says Moana. “It should give a little, like your cheek.”',
      'When the last banana is sold, Aunty counts the money and hands Moana five dollars. Moana is tired, but she is already thinking about next Saturday.'],
      ask: [['What is Moana’s job?', 'Writing the prices on cards'], ['How can you tell if a pawpaw is ripe?', 'Press it gently. It should give a little'], ['Put these in order: set up the table, load the truck, count the money.', 'Load the truck, set up the table, count the money'], ['Does Moana like helping? Find the part that tells you.', 'Yes. “She is already thinking about next Saturday”']] },
    { id: 'net', band: 2, title: 'Mending the net', text: [
      'Papa’s hands moved faster than Tama could follow. Over, under, pull. Over, under, pull.',
      '“You try,” said Papa, and dropped the net into his lap.',
      'Tama’s first knot slipped. His second knot was so tight that it made the hole smaller on one side and bigger on the other. He groaned. “It would be quicker to buy a new one.”',
      'Papa did not answer straight away. He turned the net over until he found a patch where the string was a different colour, pale and stiff with salt. “Your mother tied these when she was nine,” he said. “They are terrible knots. They have held for thirty years.”',
      'Tama looked at the lumpy knots for a long time. Then he picked up the string and began again. Over, under, pull.'],
      ask: [['Why does Tama want to buy a new net?', 'Mending is hard and his knots keep going wrong'], ['Roughly how old is Tama’s mother now? How did you work it out?', 'About 39. She was nine, thirty years ago'], ['Why does Papa show him the old knots?', 'To show that knots do not have to be perfect, and everyone starts somewhere'], ['What changes for Tama by the end?', 'He stops complaining and wants to try again']] },
    { id: 'crab', band: 2, title: 'A borrowed house', text: [
      'A hermit crab has a problem that most crabs do not. The back half of its body is soft, with no hard shell of its own. To stay safe, it moves into an empty shell left behind by a sea snail.',
      'The shell is a good home, but it never grows. The crab does. Every so often it must find a bigger one, and it is a fussy shopper. It turns a new shell over, feels inside with its claws, and only then makes a quick dash from the old home to the new one.',
      'Sometimes several hermit crabs gather around one empty shell. When the biggest crab moves in, the next crab takes the shell it left, and so on down the line.',
      'This is why it is kind to leave empty shells on the beach. One that looks perfect on your shelf might be just the right size for somebody else.'],
      ask: [['Why does a hermit crab need a shell?', 'The back half of its body is soft'], ['Why does it have to keep changing shells?', 'The crab grows but the shell does not'], ['What does “fussy shopper” tell you about the crab?', 'It checks a shell carefully before choosing it'], ['What does the writer want you to do?', 'Leave empty shells on the beach']] },
    { id: 'reef', band: 3, title: 'Why the lagoon is calm', text: [
      'Stand on the beach on a windy day and you can hear the ocean long before you feel it. Far out, a white line marks the place where waves crash onto the reef. Inside that line, the lagoon may be hardly moving.',
      'The reef is the reason. It was built over thousands of years by corals, tiny animals that leave hard skeletons behind when they die. Together they form a wall just below the surface. When a wave hits it, most of the wave’s energy is spent there, so only a small part ever reaches the sand.',
      'But calm does not always mean safe. Water that spills over the reef has to get out again, and it leaves through gaps called passages. All that water squeezing through a narrow gap makes a strong current, even when the surface looks smooth. People who know the lagoon stay well away from the passages when they swim.',
      'So the reef protects the island twice over if we understand it: once by breaking the waves, and once by reminding us that the sea keeps its own rules.'],
      ask: [['What is the reef made from?', 'The hard skeletons of corals'], ['Explain in your own words why the lagoon is calmer than the ocean.', 'Waves break on the reef and lose most of their energy there'], ['Why are the passages dangerous?', 'All the water leaves through a narrow gap, which makes a strong current'], ['The surface can look smooth over a strong current. Why does the writer include this?', 'As a warning that you cannot judge safety by looks']] },
    { id: 'phones', band: 4, title: 'Lock them away?', text: [
      'Every morning at our school, phones go into a box. By half past three, they come out again. In between, something surprising has happened: people talk.',
      'Those against the rule say that a phone is a tool, and that nobody learns to use a tool by having it locked away. It is a fair point. A calculator, a dictionary and a camera all live in that small screen, and not every family can buy the other three.',
      'Yet a hammer does not buzz while you are trying to think. The trouble with a phone is not what it can do but what it keeps asking you to do. One message leads to a video, and the video leads to twenty minutes you will never remember.',
      'Perhaps the answer is not a box but a habit. Bring the phones out when a lesson truly needs them, then put them away as firmly as you would a hammer. If we cannot manage that, the box should stay.'],
      ask: [['What is the writer’s opinion? Give it in one sentence.', 'Phones should only come out when a lesson needs them. If that fails, keep locking them up'], ['Which point from the other side does the writer accept?', 'That a phone is a useful tool, and not every family can afford the separate tools'], ['What does comparing a phone with a hammer do for the argument?', 'It shows the difference: a hammer does not interrupt you'], ['Find a sentence that uses exaggeration, and say why it is there.', '“Twenty minutes you will never remember.” It makes the wasted time feel worse']] },
    { id: 'notice', band: 5, title: 'Notice: water supply', text: [
      'Planned work on the water main will affect homes on the inland side of the main road on Tuesday 9 March. The supply will be off from 9 am until about 2 pm. If heavy rain delays the work, it will take place at the same times on Thursday 11 March instead.',
      'Before the work begins, please fill enough containers for drinking and cooking. Turn off any pump connected to the main, as running it dry can damage the motor.',
      'When the supply returns, the water may look cloudy. This is air and fine sediment, and it usually clears after a tap has run for a few minutes. Until it is clear, do not use it for drinking or for washing white clothes.',
      'Homes with their own rainwater tank that is not connected to the main will not be affected. Anyone who depends on running water for medical reasons should ring the office by midday on Friday 5 March so that a delivery can be arranged.'],
      ask: [['Heavy rain falls on Tuesday. When will the water be off?', 'Thursday 11 March, 9 am to about 2 pm'], ['Why should pumps be turned off?', 'Running a pump dry can damage its motor'], ['Whose supply will not be affected?', 'Homes with their own rainwater tank not connected to the main, and homes that are not on the inland side'], ['What is the last moment to ask for a delivery, and who can?', 'Midday, Friday 5 March. People who need running water for medical reasons'], ['The notice says “about 2 pm”. What should a careful reader take from “about”?', 'It could be earlier or later, so plan for some extra time']] },
  ];

  const WRITE = [
    ['Draw your family. Write one sentence about each person.', 'What can you see from your window?', 'My favourite thing to eat is … because …', 'Write three things a fish might say.', 'What did you do yesterday? Start with “First”.', 'If I had a pet goat, I would …'],
    ['Write how to get from your house to school. Could a stranger follow it?', 'You find a bottle on the beach with a note inside. What does it say?', 'Tell the story of a day when everything went wrong.', 'Write about someone who makes you laugh.', 'Which is better, the lagoon or the hills? Give three reasons.', 'Write a letter to a child in a cold country.'],
    ['Explain how to do something you are good at, step by step.', 'The power goes out for a whole week. What happens?', 'Describe a storm using sounds only.', 'Interview an older person. Write what you learned.', 'Should children have jobs to do at home? Say why.', 'Begin a story with: “Nobody believed me until they saw the footprints.”'],
    ['Write a speech to welcome a visitor to your village.', 'Should shops charge for plastic bags? Give both sides, then your view.', 'Tell one event twice, from two people’s points of view.', 'Describe a place you know so well that a reader could draw it.', 'Write a report on something that has changed where you live.', 'Write a scene with no speaking, where two people are angry with each other.'],
    ['“Tourism brings more good than harm.” Do you agree?', 'Write about a time you changed your mind.', 'Choose a song or poem and explain how its words work.', 'Write a letter to a newspaper about something you would fix.', 'Describe one moment as slowly as you can.', 'Should you be able to leave school at 15? Argue the side you do not believe.'],
    ['Write a formal email asking for work experience.', '“You cannot be what you cannot see.” Discuss.', 'Write a complaint that is firm, fair and polite.', 'Compare two texts you have read on the same idea.', 'Explain an idea from science to a ten-year-old.', 'What should your island protect first? Write for a decision-maker who has two minutes.'],
  ];

  // Ministry for Pacific Peoples language guide, 2026, pages 2 and 3.
  const REO = [
    { id: 'numbers', title: 'Numbers 0 to 20', cards: [
      ['0', 'Kāre'], ['1', 'Ta’i'], ['2', 'Rua'], ['3', 'Toru'], ['4', '‘Ā'], ['5', 'Rima'], ['6', 'Ono'], ['7', '‘Itu'], ['8', 'Varu'], ['9', 'Iva'], ['10', 'Ta’i nga’uru'],
      ['11', 'Ta’i nga’uru mā ta’i'], ['12', 'Ta’i nga’uru mā rua'], ['13', 'Ta’i nga’uru mā toru'], ['14', 'Ta’i nga’uru mā ‘ā'], ['15', 'Ta’i nga’uru mā rima'], ['16', 'Ta’i nga’uru mā ono'], ['17', 'Ta’i nga’uru mā ‘itu'], ['18', 'Ta’i nga’uru mā varu'], ['19', 'Ta’i nga’uru mā iva'], ['20', 'Rua nga’uru']] },
    { id: 'phrases', title: 'Everyday phrases', cards: [
      ['Hello', 'Kia orāna'], ['Good morning', 'Pōpongi meitaki'], ['How are you? (one person)', 'Pē’ea koe?'], ['I am well, thank you', 'Meitaki ‘ua au'], ['I am tired', '‘E ro’iro’i au'], ['I am happy', 'Kua mataora au'], ['And yourself?', 'E koe oki?'], ['Yes', '‘Āe'], ['No', 'Kāre'],
      ['Thank you very much (Rarotonga)', 'Meitaki ma’ata'], ['Sorry', '‘Akakoromaki mai'], ['Good luck', 'Kia manuia'], ['See you tomorrow', 'Kā kite iā koe āpōpō'], ['What is your name?', 'Ko ’ai tō’ou ingoa?'], ['Where are you from?', 'Nō ’ea mai koe?'], ['Goodbye to those leaving', '‘Aere atu rā kōtou'], ['Goodbye to those staying', 'E no’o ake rā kōtou']] },
    { id: 'praise', title: 'Words of encouragement', cards: [
      ['Well done', 'Mako'], ['Excellent', 'Meitaki ma’ata tikāi'], ['Great work', 'Meitaki ma’ata no tā’au ‘anga’anga'], ['You can do it', 'Ka rauka iā koe ‘i te rave'], ['Give it a go', 'Timata’ia'], ['Congratulations', 'Kia ‘akameitaki’ia koe'], ['Stay strong', 'Kia mātūtū ‘ua atu rāi']] },
  ];
  const REO_SOURCE = 'https://www.mpia.govt.nz/assets/2026-pacific-language-week-assets/Cook-Island-Maori-Language-Week/2026-MPP-Pacific-Language-Guide-Cook-Islands.pdf';

  // education.gov.ck, read December 2026. The page calls 19 October a Monday; it is a Tuesday.
  const TERMS = [
    { name: 'Term 1', from: '2027-01-25', to: '2027-04-02' },
    { name: 'Term 2', from: '2027-04-19', to: '2027-07-23' },
    { name: 'Term 3', from: '2027-08-09', to: '2027-10-08' },
    { name: 'Term 4', from: '2027-10-19', to: '2027-12-17' },
  ];
  const TERMS_SOURCE = 'https://education.gov.ck/?p=5945';

  const api = { BANDS, READING, WRITING, WORDS, READ, WRITE, REO, REO_SOURCE, TERMS, TERMS_SOURCE };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Content = api;
})(typeof self !== 'undefined' ? self : this);
