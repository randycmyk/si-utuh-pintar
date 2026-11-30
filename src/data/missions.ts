import { MissionSet } from '../types/game';

export const MISSION_BANK: MissionSet[] = [
  {
    title: 'Repair the Signal Bridge',
    npcName: 'Officer Bob (Bridge Guard)',
    lessons: [
      {
        npc: 'Hello, Kenzo! Welcome to Spawn Island. How are you today?',
        answer: ['I', 'am', 'very', 'good'],
        distractors: ['is', 'apple'],
        typingCue: 'Reply politely: say "I am very good"',
        speechWrong: ['The bridge is sleeping today.', 'I eat three blue shoes.'],
        indoHelp:
          'Officer Bob menanyakan kabarmu hari ini. Jawaban yang benar adalah: "I am very good" (Saya sangat baik).',
      },
      {
        npc: 'Great! Look at this bridge. Do you want to help me fix it?',
        answer: ['Yes', 'I', 'want', 'to', 'help'],
        distractors: ['No', 'sleeping'],
        typingCue: 'Agree to help: say "Yes I want to help"',
        speechWrong: ['No I am a green tree.', 'The river wants to fly.'],
        indoHelp:
          'Dia bertanya apakah kamu mau membantu memperbaiki jembatan. Jawab: "Yes I want to help" (Ya, saya ingin membantu).',
      },
      {
        npc: 'Awesome! Who is that cool robot cat with you?',
        answer: ['This', 'is', 'my', 'friend', 'Until'],
        distractors: ['are', 'dog'],
        typingCue: 'Introduce your companion: "This is my friend Until"',
        speechWrong: ['This is my yellow banana.', 'Today is a rainy shoe.'],
        indoHelp:
          'Officer Bob menanyakan siapa robot kucing di sampingmu. Jawab: "This is my friend Until" (Ini temanku Until).',
      },
      {
        npc: 'Nice to meet you, Until! First, can you see the broken wooden plank?',
        answer: ['Yes', 'I', 'can', 'see', 'it'],
        distractors: ['eat', 'blue'],
        typingCue: 'Confirm you see it: "Yes I can see it"',
        speechWrong: ['No I can drink the road.', 'My favorite color is bridge.'],
        indoHelp:
          'Dia bertanya apakah kamu bisa melihat papan kayu yang rusak. Jawab: "Yes I can see it" (Ya, saya bisa melihatnya).',
      },
      {
        npc: 'Good eyes! We need three strong wooden blocks for the bridge.',
        answer: ['I', 'have', 'three', 'wooden', 'blocks'],
        distractors: ['ten', 'water'],
        typingCue: 'Tell him you brought them: "I have three wooden blocks"',
        speechWrong: ['I have five flying pizzas.', 'There are seven purple hats.'],
        indoHelp:
          'Kita butuh 3 balok kayu kuat. Jawab: "I have three wooden blocks" (Saya punya tiga balok kayu).',
      },
      {
        npc: 'Now we need a blue power cable to turn on the bridge signal.',
        answer: ['Here', 'is', 'the', 'blue', 'cable'],
        distractors: ['red', 'shoes'],
        typingCue: 'Hand over the cable: "Here is the blue cable"',
        speechWrong: ['Here is the cold ice cream.', 'Where is the sleeping cat?'],
        indoHelp:
          'Berikan kabel daya berwarna biru kepadanya: "Here is the blue cable" (Ini kabel birunya).',
      },
      {
        npc: 'Be careful near the river! Is the water very deep?',
        answer: ['Yes', 'the', 'water', 'is', 'deep'],
        distractors: ['dry', 'book'],
        typingCue: 'Answer about the river: "Yes the water is deep"',
        speechWrong: ['Yes the table is hungry.', 'The cap is very loud.'],
        indoHelp:
          'Officer Bob bertanya apakah air sungainya dalam. Jawab: "Yes the water is deep" (Ya, airnya dalam).',
      },
      {
        npc: 'Let us push the red lever together! Are you ready, Kenzo?',
        answer: ['I', 'am', 'ready', 'right', 'now'],
        distractors: ['yesterday', 'chair'],
        typingCue: 'Say you are ready: "I am ready right now"',
        speechWrong: ['I am a wooden chair.', 'Yesterday was tomorrow morning.'],
        indoHelp:
          'Dia bertanya apakah kamu siap mendorong tuas bersama. Jawab: "I am ready right now" (Saya siap sekarang juga).',
      },
      {
        npc: 'Look! The green signal light is shining bright on the bridge!',
        answer: ['The', 'bridge', 'is', 'fixed', 'now'],
        distractors: ['hungry', 'cat'],
        typingCue: 'Celebrate the repair: "The bridge is fixed now"',
        speechWrong: ['The apple is driving fast.', 'My shoes are very sunny.'],
        indoHelp:
          'Lampu sinyal hijau menyala! Katakan bahwa jembatan sudah diperbaiki: "The bridge is fixed now".',
      },
      {
        npc: 'Thank you so much, Kenzo and Until! You saved Spawn Island!',
        answer: ['You', 'are', 'very', 'welcome'],
        distractors: ['goodbye', 'run'],
        typingCue: 'Reply politely to thank you: "You are very welcome"',
        speechWrong: ['My name is seven river.', 'Please open the rainy book.'],
        indoHelp:
          'Officer Bob mengucapkan terima kasih. Balas dengan sopan: "You are very welcome" (Sama-sama).',
      },
    ],
  },
  {
    title: 'Island Supply Patrol',
    npcName: 'Officer Bob (Bridge Guard)',
    lessons: [
      {
        npc: 'Good morning, Explorer! What is your favorite color?',
        answer: ['My', 'favorite', 'color', 'is', 'blue'],
        distractors: ['banana', 'jump'],
        typingCue: 'Answer about color: "My favorite color is blue"',
        speechWrong: ['My favorite banana is jumping.', 'The shop is seven days.'],
        indoHelp:
          'Officer Bob menanyakan warna favoritmu. Jawab: "My favorite color is blue" (Warna favoritku adalah biru).',
      },
      {
        npc: 'Blue is cool! How many days are in one week?',
        answer: ['There', 'are', 'seven', 'days'],
        distractors: ['two', 'cars'],
        typingCue: 'State days in a week: "There are seven days"',
        speechWrong: ['There are two flying cars.', 'The water is very sunny.'],
        indoHelp:
          'Berapa hari dalam satu minggu? Jawab: "There are seven days" (Ada tujuh hari).',
      },
      {
        npc: 'Correct! Look at the sky. What is the weather like today?',
        answer: ['Today', 'is', 'a', 'sunny', 'day'],
        distractors: ['pizza', 'small'],
        typingCue: 'Describe the sunny weather: "Today is a sunny day"',
        speechWrong: ['Today is a small pizza.', 'I have a wooden cloud.'],
        indoHelp:
          'Dia bertanya bagaimana cuaca hari ini. Jawab: "Today is a sunny day" (Hari ini hari yang cerah).',
      },
      {
        npc: 'Where can we buy a cool cap or cape on Spawn Island?',
        answer: ['We', 'go', 'to', 'the', 'shop'],
        distractors: ['river', 'sleep'],
        typingCue: 'Say where to buy items: "We go to the shop"',
        speechWrong: ['We sleep inside the river.', 'The leaves are bright blue.'],
        indoHelp:
          'Di mana kita bisa membeli topi atau jubah? Jawab: "We go to the shop" (Kita pergi ke toko).',
      },
      {
        npc: 'Nice! What does Kenzo like to learn every single day?',
        answer: ['I', 'like', 'to', 'learn', 'English'],
        distractors: ['table', 'cold'],
        typingCue: 'Say what you love learning: "I like to learn English"',
        speechWrong: ['I like to eat tables.', 'The bridge is very cold.'],
        indoHelp:
          'Apa yang suka dipelajari Kenzo setiap hari? Jawab: "I like to learn English" (Saya suka belajar Bahasa Inggris).',
      },
      {
        npc: 'That makes me proud! Can Until go on adventures with you?',
        answer: ['Yes', 'Until', 'is', 'with', 'me'],
        distractors: ['swim', 'heavy'],
        typingCue: 'Confirm Until is with you: "Yes Until is with me"',
        speechWrong: ['No Until is a bread.', 'The sky is heavy water.'],
        indoHelp:
          'Apakah Until ikut berpetualang bersamamu? Jawab: "Yes Until is with me" (Ya, Until bersamaku).',
      },
      {
        npc: 'Let us check the village trees. What color are the leaves?',
        answer: ['The', 'leaves', 'are', 'bright', 'green'],
        distractors: ['purple', 'fast'],
        typingCue: 'Describe the leaf color: "The leaves are bright green"',
        speechWrong: ['The leaves are running fast.', 'My cap is made of river.'],
        indoHelp:
          'Apa warna daun-daun pohon di desa? Jawab: "The leaves are bright green" (Daun-daunnya berwarna hijau cerah).',
      },
      {
        npc: 'Look at the friendly villagers walking around. What should we say?',
        answer: ['Hello', 'nice', 'to', 'meet', 'you'],
        distractors: ['window', 'loud'],
        typingCue: 'Greet them kindly: "Hello nice to meet you"',
        speechWrong: ['Goodbye loud window tree.', 'I am sitting on clouds.'],
        indoHelp:
          'Apa yang sebaiknya kita ucapkan saat menyapa penduduk desa? Jawab: "Hello nice to meet you".',
      },
      {
        npc: 'Great manners! Are we going to finish our daily goal today?',
        answer: ['Yes', 'we', 'will', 'do', 'it'],
        distractors: ['apple', 'sad'],
        typingCue: 'Show confidence: "Yes we will do it"',
        speechWrong: ['No we are red apples.', 'The cable is very sad.'],
        indoHelp:
          'Apakah kita akan menyelesaikan target harian hari ini? Jawab: "Yes we will do it" (Ya, kita akan melakukannya).',
      },
      {
        npc: 'Fantastic teamwork, Kenzo! See you on the next adventure!',
        answer: ['See', 'you', 'again', 'very', 'soon'],
        distractors: ['bread', 'tall'],
        typingCue: 'Say goodbye warmly: "See you again very soon"',
        speechWrong: ['Eat your tall wooden bread.', 'There are ten blue bridges.'],
        indoHelp:
          'Officer Bob berpamitan. Jawab: "See you again very soon" (Sampai jumpa lagi segera).',
      },
    ],
  },
];
