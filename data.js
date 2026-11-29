// All the app's content: exercises, routines, food ideas, tips.
'use strict';

// Each move has levels. Hit the top of the range on all 3 sets → unlock the next level.
const MOVES = [
  {
    id: 'push', name: 'Push', icon: '💪',
    levels: [
      { name: 'Wall push-ups', type: 'reps', min: 8, max: 12,
        tip: 'Hands on the wall at shoulder height. Keep your body in one straight line, bring your chest to the wall, push back.' },
      { name: 'Incline push-ups', type: 'reps', min: 8, max: 12,
        tip: 'Hands on a sturdy table or bed edge. Straight body, chest to the edge, elbows at about 45°, not flared out.' },
      { name: 'Knee push-ups', type: 'reps', min: 8, max: 12,
        tip: 'On your knees, straight line from knees to head. Lower your chest until it almost touches the floor.' },
      { name: 'Full push-ups', type: 'reps', min: 8, max: 12,
        tip: 'Squeeze your glutes and abs so your hips don’t sag. Chest close to the floor, then push all the way up.' },
      { name: 'Feet-raised push-ups', type: 'reps', min: 8, max: 12,
        tip: 'Feet on a bed or chair, hands on the floor. Same straight body. This works your upper chest and shoulders more.' },
    ],
  },
  {
    id: 'legs', name: 'Legs', icon: '🦵',
    levels: [
      { name: 'Chair squats', type: 'reps', min: 8, max: 12,
        tip: 'Stand in front of a chair, sit back until you touch it, stand up. Knees follow your toes, chest up.' },
      { name: 'Bodyweight squats', type: 'reps', min: 10, max: 15,
        tip: 'Feet shoulder-width apart, sit down like there’s a chair, thighs at least parallel to the floor, heels down.' },
      { name: 'Reverse lunges (each leg)', type: 'reps', min: 8, max: 12,
        tip: 'Step back, lower your back knee toward the floor, front knee over your ankle. Push through your front heel.' },
      { name: 'Split squats (each leg)', type: 'reps', min: 8, max: 12,
        tip: 'Stay in a lunge stance and go up and down. Slow and controlled, back knee almost touches the floor.' },
      { name: 'Slow squats (3 sec down)', type: 'reps', min: 10, max: 15,
        tip: 'Count 3 seconds on the way down, pause 1 second at the bottom, stand up strong.' },
    ],
  },
  {
    id: 'pull', name: 'Pull', icon: '🧗',
    levels: [
      { name: 'Prone Y-raises', type: 'reps', min: 8, max: 12,
        tip: 'Lie face down, arms in a Y shape. Lift your arms and chest a little, squeeze your shoulder blades, lower slowly.' },
      { name: 'Doorframe rows', type: 'reps', min: 8, max: 12,
        tip: 'Stand in a doorway, hold both sides of the frame, lean back with a straight body and pull your chest to the frame.' },
      { name: 'Table rows (knees bent)', type: 'reps', min: 6, max: 10,
        tip: 'Only under a heavy, sturdy table: ask a parent to check it can’t tip. Lie under the edge, grip it, pull your chest up.' },
      { name: 'Table rows (legs straight)', type: 'reps', min: 6, max: 10,
        tip: 'Same as before but legs straight, so it’s harder. Squeeze your shoulder blades together at the top.' },
      { name: 'Pull-up negatives (needs a bar)', type: 'reps', min: 3, max: 6,
        tip: 'Step up so your chin is over the bar, then lower yourself as slowly as you can (3–5 seconds).' },
    ],
  },
  {
    id: 'core', name: 'Core', icon: '🧱',
    levels: [
      { name: 'Knee plank', type: 'time', min: 15, max: 30,
        tip: 'Forearms and knees on the floor, straight line from knees to head. Breathe normally.' },
      { name: 'Plank', type: 'time', min: 20, max: 40,
        tip: 'Forearms and toes. Squeeze your glutes and abs, don’t let your hips sag or stick up.' },
      { name: 'Long plank', type: 'time', min: 40, max: 60,
        tip: 'Same plank, longer hold. If your form breaks, stop the set. Good form beats a longer time.' },
      { name: 'Plank with leg lifts', type: 'time', min: 30, max: 45,
        tip: 'In a plank, slowly lift one foot a few cm, hold 2 sec, switch. Keep your hips level.' },
    ],
  },
  {
    id: 'glutes', name: 'Glutes', icon: '🍑',
    levels: [
      { name: 'Glute bridges', type: 'reps', min: 10, max: 15,
        tip: 'Lie on your back, knees bent, feet flat. Push through your heels, lift your hips, squeeze at the top.' },
      { name: 'Paused bridges (2 sec hold)', type: 'reps', min: 10, max: 15,
        tip: 'Same bridge, but hold the top for 2 full seconds every rep.' },
      { name: 'Marching bridges', type: 'reps', min: 8, max: 12,
        tip: 'Hold a bridge, lift one knee toward your chest, put it down, switch. Hips stay level. Count each side as 1.' },
      { name: 'Single-leg bridges (each leg)', type: 'reps', min: 8, max: 12,
        tip: 'One foot on the floor, other leg straight up. Lift your hips with the one leg.' },
    ],
  },
];

const SETS = 3;

const WARMUP = [
  'Jumping jacks: 30 sec',
  'Arm circles: 10 forward, 10 back',
  'Shoulder rolls: 10',
  'Hip hinges (bend at hips, flat back): 10',
  'Easy squats: 10',
];

const STRETCHES = [
  'Neck tilts: 20 sec each side',
  'Chest stretch in a doorway: 30 sec',
  'Cat-cow: 10 slow reps',
  'Hip flexor lunge stretch: 30 sec each side',
  'Hamstring stretch: 30 sec each side',
  'Child’s pose: 30 sec',
];

// Meal slots for the plate builder
const MEALS_NORMAL = [
  { id: 'breakfast', name: 'Breakfast', main: true },
  { id: 'lunch', name: 'Lunch', main: true },
  { id: 'dinner', name: 'Dinner', main: true },
  { id: 'snack1', name: 'Snack 1', main: false },
  { id: 'snack2', name: 'Snack 2', main: false },
];
const MEALS_RAMADAN = [
  { id: 'suhoor', name: 'Suhoor', main: true },
  { id: 'iftar', name: 'Iftar', main: true },
  { id: 'dinner', name: 'Dinner', main: true },
  { id: 'snack1', name: 'Night snack', main: false },
];

const PLATE_PARTS = [
  { id: 'p', name: 'Protein', icon: '🍗' },
  { id: 'c', name: 'Carbs', icon: '🍚' },
  { id: 'v', name: 'Fruit/veg', icon: '🥦' },
  { id: 'f', name: 'Fats', icon: '🥜' },
];

// Tags: 'no cooking', '5 min', 'ask parents'
const FOOD_IDEAS = {
  breakfast: [
    ['Egg bhurji + roti', 'ask parents'],
    ['Boiled eggs + toast + glass of milk', '5 min'],
    ['Paratha + dahi', 'ask parents'],
    ['Oats with milk, banana + peanut butter', '5 min'],
    ['Poha with peanuts', 'ask parents'],
    ['Idli / dosa + sambar', 'ask parents'],
    ['Besan chilla + dahi', 'ask parents'],
    ['Bread + peanut butter + glass of milk', 'no cooking'],
  ],
  meals: [
    ['Chicken curry + rice + salad', 'ask parents'],
    ['Dal + rice + sabzi + dahi', 'ask parents'],
    ['Keema + roti + salad', 'ask parents'],
    ['Rajma chawal + dahi', 'ask parents'],
    ['Chicken biryani + raita', 'ask parents'],
    ['Fish curry + rice', 'ask parents'],
    ['Egg curry + roti', 'ask parents'],
    ['Paneer bhurji + roti', 'ask parents'],
    ['Chole + rice or roti', 'ask parents'],
    ['Soya chunks curry + rice', 'ask parents'],
  ],
  snacks: [
    ['Boiled eggs', '5 min'],
    ['Roasted chana', 'no cooking'],
    ['Peanut chikki', 'no cooking'],
    ['Roasted makhana', 'no cooking'],
    ['Banana + glass of milk', 'no cooking'],
    ['Dahi with fruit', 'no cooking'],
    ['Handful of dry fruits & nuts', 'no cooking'],
    ['Sprouts chaat', '5 min'],
    ['Egg or chicken sandwich', '5 min'],
    ['Lassi', '5 min'],
  ],
  post: [
    ['Glass of milk', 'no cooking'],
    ['Banana shake', '5 min'],
    ['Dahi + banana', 'no cooking'],
    ['Boiled eggs + fruit', '5 min'],
  ],
  suhoor: [
    ['Eggs + paratha + dahi', 'ask parents'],
    ['Oats with milk, dates & nuts', '5 min'],
    ['Keema + roti', 'ask parents'],
    ['Banana + milk + a few dates', 'no cooking'],
    ['Lots of water (sip, don’t chug)', 'no cooking'],
  ],
  iftar: [
    ['Dates + water first', 'no cooking'],
    ['Fruit chaat', '5 min'],
    ['Haleem', 'ask parents'],
    ['Lentil soup / chicken shorba', 'ask parents'],
    ['Then a full plate: chicken or mutton + rice/roti + sabzi', 'ask parents'],
    ['Milk blended with dates', '5 min'],
  ],
};

const PROTEIN_FOODS = [
  'Chicken', 'Mutton', 'Keema', 'Fish', 'Eggs', 'Dahi / curd', 'Paneer', 'Milk', 'Lassi',
  'Dal', 'Rajma', 'Chole / chana', 'Moong sprouts', 'Soya chunks', 'Peanuts',
];

const GLOW = [
  { id: 'face_am', name: 'Face washed (morning)', icon: '🧼' },
  { id: 'face_pm', name: 'Face washed (night)', icon: '🌙' },
  { id: 'moist', name: 'Moisturiser + sunscreen', icon: '🧴' },
  { id: 'teeth', name: 'Brushed + flossed', icon: '🦷' },
  { id: 'posture', name: 'Posture check', icon: '🧍' },
  { id: 'shower', name: 'Showered', icon: '🚿' },
];

const TIPS = [
  'Muscles grow while you rest, not while you train. Rest days are part of the plan.',
  'Sleep 8–10 hours. Most growth hormone is released during deep sleep.',
  'Protein at every meal: eggs, chicken, dahi, dal, paneer all count.',
  'Feeling sore the day after is normal. Sharp pain is not, so stop and rest.',
  'Good form first, more reps second.',
  'Breakfast matters. Don’t train or go to school on an empty tank.',
  'Showing up 3 times a week beats one perfect week.',
  'A glass of milk after training is simple and it works.',
  'Stand tall: shoulders back, chin level. Your rows and planks help.',
  'Water: keep a bottle with you at school.',
  'Compare yourself to last week’s you, not to edited pics online.',
  'Slow reps are harder and build more muscle than fast, sloppy ones.',
  'Your face and body change a lot between now and 18. Be patient.',
  'Sunscreen helps stop dark spots and uneven skin tone.',
  'Skip fairness creams. Healthy skin is the goal.',
  'No supplements needed. Real food does the job.',
  'Missed a day? No big deal. Just don’t miss two in a row.',
  'Breathe out on the hard part of each rep (pushing up, standing up).',
  'Phones off 30 min before bed = better sleep.',
  'Big gains come from small steps, repeated for months.',
];
