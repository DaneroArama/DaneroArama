export type ArcanaSigilKey =
  | 'fool'
  | 'magician'
  | 'priestess'
  | 'empress'
  | 'emperor'
  | 'hierophant'
  | 'lovers'
  | 'chariot'
  | 'strength'
  | 'hermit'
  | 'wheel'
  | 'justice'
  | 'hanged'
  | 'death'
  | 'temperance'
  | 'devil'
  | 'tower'
  | 'star'
  | 'moon'
  | 'sun'
  | 'judgement'
  | 'world';

export interface MajorArcanaCard {
  number: number;
  roman: string;
  id: string;
  name: string;
  keywords: [string, string, string];
  meaning: string;
  pathNote: string;
  trialNote: string;
  horizonNote: string;
  sigil: ArcanaSigilKey;
  /** Public path to the hand-inked monochrome tarot artwork. */
  image: string;
}

/**
 * Complete 22 Major Arcana tarot deck written in plain, everyday English.
 * Each card points at its matching hand-inked JPG in public/assets/tarot_cards.
 */
export const MAJOR_ARCANA: MajorArcanaCard[] = [
  {
    number: 0,
    roman: '0',
    id: 'the-fool',
    image: '/assets/tarot_cards/The Fool.jpg',
    name: 'The Fool',
    keywords: ['New start', 'Risk', 'Curiosity'],
    meaning: 'Take a small chance and stay curious.',
    pathNote: 'You are standing at a new beginning with a blank page ahead. Stay open, ask questions, and say yes to one small risk.',
    trialNote: 'Fear of looking foolish or rushing in without a plan may trip you up. Check the basics, then take one small brave step.',
    horizonNote: 'A new chapter is coming, but it needs a first step from you. Start small now and let curiosity lead.',
    sigil: 'fool',
  },
  {
    number: 1,
    roman: 'I',
    id: 'the-magician',
    image: '/assets/tarot_cards/The Magician.jpg',
    name: 'The Magician',
    keywords: ['Skill', 'Focus', 'Action'],
    meaning: 'You already have what you need. Use it with focus.',
    pathNote: 'You already have the tools and ability you need. Pick one clear goal and put your full focus on it.',
    trialNote: 'Scattered focus or doubting your own skills may get in the way. Pick one goal and stop waiting for the perfect moment.',
    horizonNote: 'Clear, focused action will help you build what you want. Stop planning and start doing the next obvious step.',
    sigil: 'magician',
  },
  {
    number: 2,
    roman: 'II',
    id: 'the-high-priestess',
    image: '/assets/tarot_cards/The High Priestess.jpg',
    name: 'High Priestess',
    keywords: ['Gut feeling', 'Quiet', 'Insight'],
    meaning: 'Slow down and trust your gut.',
    pathNote: 'The full answer is not visible yet, so do not force it. Pause, listen to your gut, and watch what unfolds.',
    trialNote: 'Overthinking or pushing for an answer too soon may cloud your judgment. Sit with what you do not know yet and trust your gut.',
    horizonNote: 'A hidden answer will become clear when you are ready. Keep space for quiet reflection instead of rushing a decision.',
    sigil: 'priestess',
  },
  {
    number: 3,
    roman: 'III',
    id: 'the-empress',
    image: '/assets/tarot_cards/The Empress.jpg',
    name: 'The Empress',
    keywords: ['Growth', 'Care', 'Creativity'],
    meaning: 'Good things grow when you give them time and care.',
    pathNote: 'What you are building needs steady care, not pressure. Keep tending it with creativity and let it grow at its own pace.',
    trialNote: 'Impatience or neglecting your own needs may slow your growth. Keep caring for the work, but do not forget to care for yourself too.',
    horizonNote: 'Your steady effort will bring a rich reward. Keep giving it care and you will see real growth in the long run.',
    sigil: 'empress',
  },
  {
    number: 4,
    roman: 'IV',
    id: 'the-emperor',
    image: '/assets/tarot_cards/The Emperor.jpg',
    name: 'The Emperor',
    keywords: ['Order', 'Structure', 'Discipline'],
    meaning: 'Clear plans and simple rules help you stay strong.',
    pathNote: 'Set clear limits and build a strong routine. Decide what matters, make simple rules, and stick to them.',
    trialNote: 'Rigid control or too many rules may make things feel heavy. Keep the structure simple and leave room to adjust.',
    horizonNote: 'Steady structure will bring you lasting success. A clear plan and consistent steps will make your position secure.',
    sigil: 'emperor',
  },
  {
    number: 5,
    roman: 'V',
    id: 'the-hierophant',
    image: '/assets/tarot_cards/The Hierophant.jpg',
    name: 'The Hierophant',
    keywords: ['Learning', 'Tradition', 'Guidance'],
    meaning: 'Learn the basics well before you try something new.',
    pathNote: 'Ask for advice and follow proven steps. You do not need to reinvent everything; use what already works.',
    trialNote: 'Pride or refusing to ask for help may slow you down. You do not have to figure everything out alone.',
    horizonNote: 'Others will soon look to you for guidance. Keep learning, then share what you know with confidence.',
    sigil: 'hierophant',
  },
  {
    number: 6,
    roman: 'VI',
    id: 'the-lovers',
    image: '/assets/tarot_cards/The Lovers.jpg',
    name: 'The Lovers',
    keywords: ['Choice', 'Values', 'Connection'],
    meaning: 'Choose what matters most to you.',
    pathNote: 'Pick the option that lines up with what matters most to you. Be honest about what your heart actually wants.',
    trialNote: 'Trying to please everyone may pull you away from what you really want. Choose from your own values, not from fear of disappointing others.',
    horizonNote: 'The right people will join you when you follow your values. Choose from honesty and the right connections will grow.',
    sigil: 'lovers',
  },
  {
    number: 7,
    roman: 'VII',
    id: 'the-chariot',
    image: '/assets/tarot_cards/The Chariot.jpg',
    name: 'The Chariot',
    keywords: ['Drive', 'Focus', 'Victory'],
    meaning: 'Keep moving forward and do not lose focus.',
    pathNote: 'Stay focused and keep moving forward. Do not let distractions slow you down; aim straight at the goal.',
    trialNote: 'Lack of focus or pulling in two directions may stall you. Decide on one direction and let the rest wait.',
    horizonNote: 'Your drive will help you get past the next hurdle. Keep your direction clear and you will reach the finish line.',
    sigil: 'chariot',
  },
  {
    number: 8,
    roman: 'VIII',
    id: 'strength',
    image: '/assets/tarot_cards/Strength.jpg',
    name: 'Strength',
    keywords: ['Calm', 'Patience', 'Courage'],
    meaning: 'Stay calm. Quiet courage is stronger than force.',
    pathNote: 'Be patient and handle this with a steady mind. Quiet confidence will work better than pushing or forcing.',
    trialNote: 'Frustration or trying to force a result may drain you. Soften your grip and stay patient with the process.',
    horizonNote: 'Your calm strength will help you take on bigger things. Trust your inner courage when pressure rises.',
    sigil: 'strength',
  },
  {
    number: 9,
    roman: 'IX',
    id: 'the-hermit',
    image: '/assets/tarot_cards/The Hermit.jpg',
    name: 'The Hermit',
    keywords: ['Quiet time', 'Thinking', 'Clear mind'],
    meaning: 'Take some quiet time to find your next step.',
    pathNote: 'Step back and think before you act. Clarity will come in quiet moments, not in the noise.',
    trialNote: 'Isolating yourself or overthinking alone may keep you stuck. Take quiet time, but share the load when you need to.',
    horizonNote: 'Your own inner guide will show you the way. Take time to reflect and trust the answer you find inside.',
    sigil: 'hermit',
  },
  {
    number: 10,
    roman: 'X',
    id: 'wheel-of-fortune',
    image: '/assets/tarot_cards/Wheel Of Fortune.jpg',
    name: 'Wheel of Fortune',
    keywords: ['Change', 'Timing', 'Luck'],
    meaning: 'Life keeps turning. Stay calm and ready.',
    pathNote: 'Things are shifting right now, so stay flexible. Move with the change instead of fighting it.',
    trialNote: 'Trying to control everything or resisting change may cause stress. Accept that things are shifting and keep your footing.',
    horizonNote: 'Good timing will reward you when you are ready. Stay calm, keep preparing, and watch for the opening.',
    sigil: 'wheel',
  },
  {
    number: 11,
    roman: 'XI',
    id: 'justice',
    image: '/assets/tarot_cards/Justice.jpg',
    name: 'Justice',
    keywords: ['Truth', 'Balance', 'Fairness'],
    meaning: 'Be honest and look at all sides before you decide.',
    pathNote: 'Check the facts and look at all sides before deciding. Be honest with yourself and others.',
    trialNote: 'Bias or avoiding a hard truth may cloud the decision. Look at the facts honestly, even the parts you would rather skip.',
    horizonNote: 'You will get back what you put in. Fair choices now will bring a balanced result later.',
    sigil: 'justice',
  },
  {
    number: 12,
    roman: 'XII',
    id: 'the-hanged-man',
    image: '/assets/tarot_cards/The Hanged Man.jpg',
    name: 'The Hanged Man',
    keywords: ['Pause', 'New view', 'Let go'],
    meaning: 'Look at the problem from a different angle.',
    pathNote: 'Let go of one old idea and try a new angle. Waiting is not wasted time here; it is part of the answer.',
    trialNote: 'Stubbornness or refusing to wait may keep you stuck. Loosen your grip on the old view and give the pause a chance.',
    horizonNote: 'A simple change in view will solve the problem. Be willing to release old thinking and the next step will appear.',
    sigil: 'hanged',
  },
  {
    number: 13,
    roman: 'XIII',
    id: 'death',
    image: '/assets/tarot_cards/Death.jpg',
    name: 'Death',
    keywords: ['Ending', 'Change', 'Fresh start'],
    meaning: 'Let go of the old to make room for the new.',
    pathNote: 'Let go of what no longer helps you. It is safe to close this door so your energy can move to what is next.',
    trialNote: 'Holding on to the past or fearing the ending may keep you stuck. Letting go is hard, but it is the only way forward here.',
    horizonNote: 'A fresh start will make space for something better. Accept the ending and a stronger chapter will open.',
    sigil: 'death',
  },
  {
    number: 14,
    roman: 'XIV',
    id: 'temperance',
    image: '/assets/tarot_cards/The Temperence.jpg',
    name: 'Temperance',
    keywords: ['Balance', 'Patience', 'Mix'],
    meaning: 'Find a healthy balance and take things slowly.',
    pathNote: 'Mix work and rest, and keep things in balance. Small steady steps will work better than sudden bursts.',
    trialNote: 'Going to extremes or burning yourself out may knock things off balance. Slow down and even out your pace.',
    horizonNote: 'A calm, steady mix will become your strength. Patience and balance will carry you to a solid outcome.',
    sigil: 'temperance',
  },
  {
    number: 15,
    roman: 'XV',
    id: 'the-devil',
    image: '/assets/tarot_cards/The Devil.jpg',
    name: 'The Devil',
    keywords: ['Habit', 'Temptation', 'Choice'],
    meaning: 'Check what is holding you back. You can choose again.',
    pathNote: 'Look at your habits and see what is holding you back. You are not stuck; you can choose a different way now.',
    trialNote: 'A tempting shortcut or an old habit may pull you off track. Notice the pattern and choose one small way to break it.',
    horizonNote: 'Breaking one bad habit will free up your energy. Cut the one thing that drains you and you will move much faster.',
    sigil: 'devil',
  },
  {
    number: 16,
    roman: 'XVI',
    id: 'the-tower',
    image: '/assets/tarot_cards/The Tower.jpg',
    name: 'The Tower',
    keywords: ['Surprise', 'Truth', 'Rebuild'],
    meaning: 'A sudden change clears away what was not working.',
    pathNote: 'Build again on honest ground. Let go of the old structure and start with what is real.',
    trialNote: 'Resisting the shake-up or patching things too quickly may prolong the trouble. Let the old structure fall and rebuild cleanly.',
    horizonNote: 'A bold rebuild will make things stronger. Once the dust settles, you will have a better base than before.',
    sigil: 'tower',
  },
  {
    number: 17,
    roman: 'XVII',
    id: 'the-star',
    image: '/assets/tarot_cards/The Star.jpg',
    name: 'The Star',
    keywords: ['Hope', 'Dream', 'Calm'],
    meaning: 'Stay hopeful and keep moving toward what you want.',
    pathNote: 'Trust the long road and keep moving toward what you want. Recovery and clarity are closer than they feel.',
    trialNote: 'Doubt or impatience may make the goal feel far away. Keep going even when progress feels small.',
    horizonNote: 'New hope will bring you closer to your dream. Keep taking small steps and your goal will come into reach.',
    sigil: 'star',
  },
  {
    number: 18,
    roman: 'XVIII',
    id: 'the-moon',
    image: '/assets/tarot_cards/The Moon.jpg',
    name: 'The Moon',
    keywords: ['Dream', 'Doubt', 'Not knowing'],
    meaning: 'When things feel unclear, move slowly and trust your gut.',
    pathNote: 'Do not rush and do not assume the worst. Move slowly, check what is real, and let the answer come to you.',
    trialNote: 'Fear or imagination running wild may make things look worse than they are. Check what is real before you react.',
    horizonNote: 'Your imagination will show you a new path, but keep your feet on the ground. Trust your gut and test your ideas before you leap.',
    sigil: 'moon',
  },
  {
    number: 19,
    roman: 'XIX',
    id: 'the-sun',
    image: '/assets/tarot_cards/The Sun.jpg',
    name: 'The Sun',
    keywords: ['Joy', 'Clarity', 'Success'],
    meaning: 'Step into the light. Let your work be seen.',
    pathNote: 'Keep it simple and bright. Share your progress and let people see what you have done.',
    trialNote: 'Overconfidence or hiding your work may block the good news. Stay humble, stay visible, and share the credit.',
    horizonNote: 'Success and good news are on the way. Stay open, generous, and visible to receive them.',
    sigil: 'sun',
  },
  {
    number: 20,
    roman: 'XX',
    id: 'judgement',
    image: '/assets/tarot_cards/The Judgement.jpg',
    name: 'Judgement',
    keywords: ['Wake-up call', 'Purpose', 'Big step'],
    meaning: 'You are ready for more. Take the next step.',
    pathNote: 'Step up and claim what you are ready to do. Answer the call instead of waiting for permission.',
    trialNote: 'Second-guessing or waiting for a perfect moment may hold you back. Trust that you are ready and take the next step.',
    horizonNote: 'A big milestone will invite you onto a larger stage. Say yes to the next level when it arrives.',
    sigil: 'judgement',
  },
  {
    number: 21,
    roman: 'XXI',
    id: 'the-world',
    image: '/assets/tarot_cards/The World.jpg',
    name: 'The World',
    keywords: ['Finished', 'Pride', 'Next step'],
    meaning: 'Celebrate what you finished, then look to the next step.',
    pathNote: 'Be proud of how far you have come. Tie up loose ends and look ahead to what is next.',
    trialNote: 'Loose ends or fear of what comes after may keep you from moving on. Finish what is unfinished and let yourself celebrate.',
    horizonNote: 'A full circle will open the door to a bigger world. Complete this chapter and a wider opportunity will follow.',
    sigil: 'world',
  },
];
