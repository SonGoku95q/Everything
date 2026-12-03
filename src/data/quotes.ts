export type Mood = 'down' | 'stressed' | 'tired' | 'anxious' | 'unmotivated' | 'lonely' | 'smile';

export type Quote = { text: string; author: string; mood: Mood | 'any' };

export const MOODS: { key: Mood; label: string; emoji: string; hug: string }[] = [
  { key: 'down', label: 'Feeling down', emoji: '🌧️', hug: 'Rainy days pass. Here is something warm.' },
  { key: 'stressed', label: 'Stressed', emoji: '🌀', hug: 'Breathe out slowly. Read this twice.' },
  { key: 'tired', label: 'Tired', emoji: '🥱', hug: 'Rest is allowed. This one is for you.' },
  { key: 'anxious', label: 'Anxious', emoji: '🫧', hug: 'You are safe in this moment.' },
  { key: 'unmotivated', label: 'Stuck', emoji: '🐢', hug: 'Small steps still move you forward.' },
  { key: 'lonely', label: 'Lonely', emoji: '🌙', hug: 'You matter more than you know.' },
  { key: 'smile', label: 'Need a smile', emoji: '🌼', hug: 'A little sunshine coming up.' },
];

/** Unattributed lines are written for this app. */
const q = (mood: Mood, text: string, author = ''): Quote => ({ text, author, mood });

export const QUOTES: Quote[] = [
  // ---- Feeling down ----
  q('down', 'You have survived every bad day so far. That is a perfect record.'),
  q('down', 'This is a chapter, not the whole story.'),
  q('down', 'Even the darkest night will end and the sun will rise.', 'Victor Hugo'),
  q('down', 'Be gentle with yourself. You are doing the best you can with what you have today.'),
  q('down', 'Storms make trees take deeper roots.', 'Dolly Parton'),
  q('down', 'It is okay to not be okay. It is not okay to give up on yourself.'),
  q('down', 'And when the rain falls, remember: it is also watering what will bloom.'),
  q('down', 'Verily, with hardship comes ease.', 'Qur’an 94:6'),
  q('down', 'Hope is being able to see that there is light despite all of the darkness.', 'Desmond Tutu'),
  q('down', 'The wound is the place where the Light enters you.', 'Rumi'),
  q('down', 'Your current situation is not your final destination.'),
  q('down', 'One bad day does not cancel out all the good ones, and it will not cancel the ones to come.'),
  q('down', 'Fall seven times, stand up eight.', 'Japanese proverb'),
  q('down', 'You are allowed to be both a masterpiece and a work in progress.', 'Sophia Bush'),
  q('down', 'Tough times never last, but tough people do.', 'Robert H. Schuller'),
  q('down', 'Cry if you need to. Then wash your face, drink some water, and try again tomorrow.'),
  q('down', 'Look how far you have come. The person you were a year ago would be proud of you.'),
  q('down', 'Allah does not burden a soul beyond that it can bear.', 'Qur’an 2:286'),
  q('down', 'Not every day is good, but there is something good in every day.'),
  q('down', 'The sun will rise and we will try again.', 'Twenty One Pilots'),
  q('down', 'Don’t grieve. Anything you lose comes round in another form.', 'Rumi'),
  q('down', 'Healing is not linear. A step back is still part of the path.'),

  // ---- Stressed ----
  q('stressed', 'You don’t have to see the whole staircase, just take the first step.', 'Martin Luther King Jr.'),
  q('stressed', 'Almost everything will work again if you unplug it for a few minutes, including you.', 'Anne Lamott'),
  q('stressed', 'Do the next right thing. Just the next one.'),
  q('stressed', 'You can’t calm the storm, so stop trying. What you can do is calm yourself. The storm will pass.', 'Timber Hawkeye'),
  q('stressed', 'One task at a time. One breath at a time. One day at a time.'),
  q('stressed', 'The greatest weapon against stress is our ability to choose one thought over another.', 'William James'),
  q('stressed', 'Not everything urgent is important. Pick one important thing.'),
  q('stressed', 'It’s not the load that breaks you down, it’s the way you carry it.', 'Lou Holtz'),
  q('stressed', 'Write it down. A worry on paper is half its size.'),
  q('stressed', 'Rule number one: don’t sweat the small stuff. Rule number two: it’s all small stuff.', 'Richard Carlson'),
  q('stressed', 'Slow is smooth, and smooth is fast.'),
  q('stressed', 'Within you there is a stillness and a sanctuary to which you can retreat at any time.', 'Hermann Hesse'),
  q('stressed', 'You are not behind. You are on your own timeline.'),
  q('stressed', 'Money problems, work problems, people problems: they all have solutions, and you have solved harder ones.'),
  q('stressed', 'Put down the phone. Drink some water. Unclench your jaw. Drop your shoulders.'),
  q('stressed', 'Nothing is permanent in this wicked world, not even our troubles.', 'Charlie Chaplin'),
  q('stressed', 'If it can be fixed, fix it. If it can’t, let it rest. Either way, stop carrying it all night.'),
  q('stressed', 'Tension is who you think you should be. Relaxation is who you are.'),
  q('stressed', 'Do what you can, with what you have, where you are.', 'Theodore Roosevelt'),
  q('stressed', 'Progress, not perfection.'),

  // ---- Tired ----
  q('tired', 'Rest is not quitting. It is how you keep going.'),
  q('tired', 'Even the moon takes time to become full again.'),
  q('tired', 'If you get tired, learn to rest, not to quit.', 'Banksy'),
  q('tired', 'You have been strong for a long time. Let yourself be soft for a while.'),
  q('tired', 'Sleep is the best meditation.', 'Dalai Lama'),
  q('tired', 'Today, a small win is enough. Tomorrow you can do more.'),
  q('tired', 'A good laugh and a long sleep are the best cures in the doctor’s book.', 'Irish proverb'),
  q('tired', 'You don’t have to earn your rest.'),
  q('tired', 'Nature does not hurry, yet everything is accomplished.', 'Lao Tzu'),
  q('tired', 'Tea, a blanket, and an early night are a perfectly valid plan.'),
  q('tired', 'Your worth is not measured by how productive you were today.'),
  q('tired', 'Take a break. The work will still be there; make sure you are too.'),
  q('tired', 'Burnout is not a badge of honour. Recharge without guilt.'),
  q('tired', 'It’s okay to close the laptop.'),
  q('tired', 'There is virtue in work and there is virtue in rest. Use both and overlook neither.', 'Alan Cohen'),
  q('tired', 'You did enough today. You are enough today.'),
  q('tired', 'Seasons of rest are part of every harvest.'),
  q('tired', 'Tomorrow is a new day with no mistakes in it yet.', 'L. M. Montgomery'),

  // ---- Anxious ----
  q('anxious', 'Breathe in for four. Hold for four. Out for four. You are here, and you are okay.'),
  q('anxious', 'You’ve been through worse and you made it. You will make it through this too.'),
  q('anxious', 'Worrying does not take away tomorrow’s troubles. It takes away today’s peace.'),
  q('anxious', 'Feelings are just visitors. Let them come and go.', 'Mooji'),
  q('anxious', 'Nothing diminishes anxiety faster than action.', 'Walter Anderson'),
  q('anxious', 'The thing you are afraid of is usually smaller up close.'),
  q('anxious', 'Do not anticipate trouble or worry about what may never happen. Keep in the sunlight.', 'Benjamin Franklin'),
  q('anxious', 'Name five things you can see. Four you can touch. Three you can hear. You are here.'),
  q('anxious', 'Just because you think it, doesn’t mean it’s true.'),
  q('anxious', 'Put your trust in Allah, then tie your camel: do your part and let go of the rest.'),
  q('anxious', 'We suffer more often in imagination than in reality.', 'Seneca'),
  q('anxious', 'You are the sky. Everything else is just the weather.', 'Pema Chödrön'),
  q('anxious', 'Courage is not the absence of fear, but acting in spite of it.'),
  q('anxious', 'Most of what you fear will never happen. The rest you can handle.'),
  q('anxious', 'Verily, in the remembrance of Allah do hearts find rest.', 'Qur’an 13:28'),
  q('anxious', 'One minute of slow breathing changes more than an hour of worrying.'),
  q('anxious', 'Let go of what you can’t control. Hold on to who you are.'),
  q('anxious', 'This feeling is temporary. You are not.'),

  // ---- Stuck / unmotivated ----
  q('unmotivated', 'Start where you are. Use what you have. Do what you can.', 'Arthur Ashe'),
  q('unmotivated', 'The secret of getting ahead is getting started.', 'Mark Twain'),
  q('unmotivated', 'Two minutes. Just start for two minutes. Momentum will do the rest.'),
  q('unmotivated', 'Discipline is choosing between what you want now and what you want most.'),
  q('unmotivated', 'It always seems impossible until it’s done.', 'Nelson Mandela'),
  q('unmotivated', 'You don’t need more motivation. You need a smaller first step.'),
  q('unmotivated', 'Action is the foundational key to all success.', 'Pablo Picasso'),
  q('unmotivated', 'A year from now you will wish you had started today.', 'Karen Lamb'),
  q('unmotivated', 'Small daily improvements are the key to staggering long-term results.'),
  q('unmotivated', 'The best time to plant a tree was 20 years ago. The second best time is now.', 'Chinese proverb'),
  q('unmotivated', 'Dreams don’t work unless you do.', 'John C. Maxwell'),
  q('unmotivated', 'Done is better than perfect.'),
  q('unmotivated', 'You are one decision away from a totally different week.'),
  q('unmotivated', 'Your companies, your projects, your future: they are all built one ordinary day at a time.'),
  q('unmotivated', 'Don’t watch the clock; do what it does. Keep going.', 'Sam Levenson'),
  q('unmotivated', 'What you do today can improve all your tomorrows.', 'Ralph Marston'),
  q('unmotivated', 'Motivation gets you going, but habit gets you there.', 'Zig Ziglar'),
  q('unmotivated', 'Pick the smallest task on your list and finish it. Then pick another.'),
  q('unmotivated', 'The man who moves a mountain begins by carrying away small stones.', 'Confucius'),
  q('unmotivated', 'Believe you can and you’re halfway there.', 'Theodore Roosevelt'),
  q('unmotivated', 'Everything you want is on the other side of the first five minutes.'),
  q('unmotivated', 'Little by little, one travels far.', 'J. R. R. Tolkien'),

  // ---- Lonely ----
  q('lonely', 'You are not alone in feeling alone. Reach out; someone is glad to hear from you.'),
  q('lonely', 'Call someone you love today. Not for a reason. Just to hear their voice.'),
  q('lonely', 'Be the friend to yourself that you have been to others.'),
  q('lonely', 'What you seek is seeking you.', 'Rumi'),
  q('lonely', 'Somewhere, someone is thinking of you with a smile.'),
  q('lonely', 'Loneliness is a sign you are in need of something, not a sign that something is wrong with you.'),
  q('lonely', 'You are a whole person on your own, and good company too.'),
  q('lonely', 'And He is with you wherever you are.', 'Qur’an 57:4'),
  q('lonely', 'Sometimes the people around you won’t understand your journey. They don’t need to; it’s not for them.'),
  q('lonely', 'The kindest thing you can do on a lonely day is to be kind to someone else.'),
  q('lonely', 'Go outside. Say salaam to the shopkeeper. Small connections count.'),
  q('lonely', 'You have a seat at the table of this world, and it would be emptier without you.'),
  q('lonely', 'Solitude is where I place my chaos to rest and awaken my inner peace.', 'Nikki Rowe'),
  q('lonely', 'There are people who would be so happy to hear from you. Send that message.'),
  q('lonely', 'In the sweetness of friendship let there be laughter, and sharing of pleasures.', 'Kahlil Gibran'),
  q('lonely', 'You are deeply loved, even on days you cannot feel it.'),

  // ---- Need a smile ----
  q('smile', 'Fun fact: sea otters hold hands while they sleep so they don’t drift apart. 🦦'),
  q('smile', 'You are the human equivalent of a warm cup of chai on a cold evening. ☕'),
  q('smile', 'A smile is a curve that sets everything straight.', 'Phyllis Diller'),
  q('smile', 'Somewhere a dog is very happy to see someone. Hopefully that someone is you soon. 🐶'),
  q('smile', 'Your bank account might be thinking about you less than your mother does. Call her. 📞'),
  q('smile', 'Today’s forecast: 100% chance of you being awesome. 🌤️'),
  q('smile', 'Keep your face always toward the sunshine, and shadows will fall behind you.', 'Walt Whitman'),
  q('smile', 'You opened this app looking for a smile. That means you still believe in good things. 🌼'),
  q('smile', 'A day without laughter is a day wasted.', 'Charlie Chaplin'),
  q('smile', 'If you were a vegetable you’d be a cute-cumber. 🥒'),
  q('smile', 'Plot twist: everything works out. 🎬'),
  q('smile', 'Cows have best friends and get stressed when separated. Find your cow. 🐄'),
  q('smile', 'Life is short. Smile while you still have teeth. 😁'),
  q('smile', 'Even your to-do list is proud of you for opening this app.'),
  q('smile', 'Happiness is not something ready-made. It comes from your own actions.', 'Dalai Lama'),
  q('smile', 'Celebrate tiny wins: you drank water today, right? Go drink some. 💧'),
  q('smile', 'The most wasted of all days is one without laughter.', 'E. E. Cummings'),
  q('smile', 'You are proof that good things exist. ✨'),
  q('smile', 'Penguins propose with pebbles. Find someone who looks at you the way a penguin looks at a good pebble. 🐧'),
  q('smile', 'Be like a pineapple: stand tall, wear a crown, and be sweet on the inside. 🍍'),
];

export function quotesForMood(mood: Mood): Quote[] {
  return QUOTES.filter((x) => x.mood === mood);
}

/** Stable "quote of the day": same quote all day, changes every midnight. */
export function quoteOfTheDay(date: string, pool: Quote[] = QUOTES): Quote {
  let h = 0;
  for (const ch of date) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}

/** Random pick that avoids repeating the previous line. */
export function pickRandom<T extends { text: string }>(pool: T[], previous?: string, rand: () => number = Math.random): T | undefined {
  if (pool.length === 0) return undefined;
  if (pool.length === 1) return pool[0];
  let pick = pool[Math.floor(rand() * pool.length)];
  for (let i = 0; i < 5 && pick.text === previous; i++) pick = pool[Math.floor(rand() * pool.length)];
  return pick;
}
