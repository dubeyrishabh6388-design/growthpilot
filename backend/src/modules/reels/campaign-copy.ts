// BR-010/015 FR-SOC-01 RULE-01/04/05. Keep each caption on the same customer journey as its six scenes.
type Options = [string, string, string, string];
type Campaign = {
  keyword: string;
  tags: string;
  hooks: Options;
  solutions: Options;
  examples: Options;
  choices: Options;
  outcomes: Options;
  invitations: Options;
};

const campaigns: Record<string, Campaign> = {
  gym: {
    keyword: 'GYM',
    tags: '#GymMarketing #LocalAds #WhatsAppMarketing #LeadGeneration',
    hooks: [
      'Likes aa rahe hain. Gym trial pe kaun aaya?',
      'Gym ki Reel se trial kaise book hoga?',
      'Aas-paas ke log aapka gym kaise try karein?',
      'Gym ke kis ad se log reception tak aaye?',
    ],
    solutions: [
      'Trycorane ka gym marketing demo dekhiye. Instagram ad aapke gym ke aas-paas ke logon ke liye hai.',
      'Is demo mein Trycorane aapke area ke liye ek local gym ad banata hai.',
      'Trycorane ke is demo mein gym ke local Instagram ad se seedha WhatsApp khulta hai.',
      'Gym owners ke liye Trycorane ka demo dekhiye. Campaign ka goal hai local trial bookings.',
    ],
    examples: [
      'Ad mein pehli class free hai, subah ya shaam.',
      'Offer simple hai. Pehla workout free, time aapki marzi ka.',
      'Subah ki class ho ya shaam ki, pehla trial free hai.',
      'Ad mein free trial ke saath dono batches ki timing dikhti hai.',
    ],
    choices: [
      'Interested log WhatsApp par apna time bhejte hain.',
      'WhatsApp par bas batana hai ki kaunsa batch chahiye.',
      'Koi office ke baad aana chahe toh WhatsApp par shaam ka slot chun sakta hai.',
      'WhatsApp chat mein subah ya shaam ka time chun kar bhej sakte hain.',
    ],
    outcomes: [
      'Reception pe check-in ko booking se match karke dekhiye kis ad se log aaye.',
      'Har ad ke liye trial bookings aur actual gym visits alag giniye.',
      'Agla ad chunne se pehle dekhiye kis ad se kitne log workout karne aaye.',
      'Booking ke saath ad ka naam rakhiye aur trial ke din attendance mark kijiye.',
    ],
    invitations: [
      'Apne gym ka ad plan chahiye?',
      'Apne area mein trial campaign chalana hai?',
      'Aapke gym mein bhi trial classes hoti hain?',
      'Gym ke liye WhatsApp enquiries chahiye?',
    ],
  },
  salon: {
    keyword: 'SALON',
    tags: '#SalonMarketing #InstagramAds #WhatsAppBooking #LocalBusiness',
    hooks: [
      'Haircut pasand aaya. Appointment kaise lein?',
      'Salon ki Reel se booking tak kya hota hai?',
      'Salon ka khaali slot kaise promote karein?',
      'Kaun sa ad clients ko salon tak laaya?',
    ],
    solutions: [
      'Trycorane ke is salon marketing demo mein local ad ke saath WhatsApp booking ka option hai.',
      'Is demo mein Trycorane salon ke aas-paas ke logon ke liye Instagram ad banata hai.',
      'Trycorane ka local ads demo dekhiye. Goal hai aapke salon mein haircut appointments.',
      'Trycorane ke is demo mein Instagram se appointment ki baat seedha WhatsApp par hoti hai.',
    ],
    examples: [
      'Ad mein haircut ki photo ke saath booking ka option dikhta hai.',
      'Haircut ka look dekhiye aur wahin se salon ko message kijiye.',
      'Ad dekhte hi pata chalta hai ki haircut ke liye kahan tap karna hai.',
      'Salon ka kaam dikhane ke liye ad mein haircut ki ek jhalak hai.',
    ],
    choices: [
      'Client WhatsApp par apna preferred time bhejta hai.',
      'WhatsApp chat mein client haircut ka slot pooch sakta hai.',
      'Salon ki team WhatsApp par available time confirm kar sakti hai.',
      'Client aur stylist WhatsApp par milkar appointment ka time tay kar sakte hain.',
    ],
    outcomes: [
      'Appointment ke din check-in note kijiye. Kis ad se client aaya tha?',
      'Har ad ki enquiries aur salon mein hue visits alag giniye.',
      'Booking ko ad se jodiye taaki pata chale kaun se ad se haircut hua.',
      'Agla campaign plan karte waqt dekhiye kis ad se kitne clients salon aaye.',
    ],
    invitations: [
      'Apne salon ka campaign discuss karna hai?',
      'Haircut bookings ke liye local ads chahiye?',
      'Apne salon ki appointments WhatsApp par lena chahte hain?',
      'Salon ke liye Instagram ad banwana hai?',
    ],
  },
  bakery: {
    keyword: 'WEBSITE',
    tags: '#BakeryWebsite #CakeOrdering #WebDevelopment #OnlineStore',
    hooks: [
      'Har cake order par wahi teen sawaal?',
      'Kitne ka cake hai? Kal pickup kar sakte hain?',
      'Cake ka rate baar-baar DM mein bhejte hain?',
      'Bakery ki website se cake kaise order karein?',
    ],
    solutions: [
      'Trycorane ki bakery website ka demo dekhiye. Cake se pickup tak saari details ek jagah hain.',
      'Is demo mein Trycorane ne bakery ke liye online cake ordering ka page banaya hai.',
      'Trycorane ke is website demo mein customer khud cake ka size aur pickup time chunta hai.',
      'Trycorane ka bakery store demo dekhiye. Phone par hi menu se order tak ka kaam ho jaata hai.',
    ],
    examples: [
      'Maan lijiye aapko chocolate cake chahiye.',
      'Menu mein chocolate cake ki photo par tap kijiye.',
      'Aaj ka example hai chocolate cake ka order.',
      'Chocolate cake ke page par size ke options hain.',
    ],
    choices: [
      'Ek kilo chunte hi uska price dikh jaata hai.',
      'Aadha kilo ya ek kilo? Size badalte hi daam bhi badalta hai.',
      'Size ke saath price update hota hai, toh budget ke hisaab se chun sakte hain.',
      'Alag sizes ke daam dekhne ke liye bas weight badalna hai.',
    ],
    outcomes: [
      'Ab naam aur pickup time daaliye. Bakery ko order ki details ek saath milti hain.',
      'Pickup ka slot chun kar naam ke saath order bhej sakte hain.',
      'Order bhejne se pehle cake ka size, daam aur pickup time ek saath check kijiye.',
      'Baker ko ek hi order mein pata chal jaata hai ki kaunsa cake kab taiyaar rakhna hai.',
    ],
    invitations: [
      'Apni bakery ka website demo chahiye?',
      'Cake orders apni website par lena chahte hain?',
      'Apni bakery ka online menu banwana hai?',
      'Aapke cake menu ke liye bhi aisa order page chahiye?',
    ],
  },
  fashion: {
    keyword: 'STORE',
    tags: '#FashionEcommerce #OnlineClothingStore #WebsiteDesign #EcommerceDevelopment',
    hooks: [
      'Shirt pasand aayi. Mera size milega?',
      'Har shirt ka size aur colour DM mein batayein?',
      'Kapdon ki dukaan online kaise laayein?',
      'Shirt ki photo se order tak kitne steps?',
    ],
    solutions: [
      'Trycorane ka online clothing store demo dekhiye. Shopping phone par hi ho jaati hai.',
      'Is demo mein Trycorane ne kapdon ki dukaan ke liye ecommerce website banayi hai.',
      'Trycorane ke is fashion website demo mein customer apni pasand ki shirt order kar sakta hai.',
      'Trycorane ka store demo dekhiye. Website par shirt chunne se delivery tak ke steps saaf hain.',
    ],
    examples: [
      'Shirt ke page par hi size aur colour ke options hain.',
      'Collection mein se apni pasand ki shirt kholiye.',
      'Maan lijiye aapko photo mein dikh rahi shirt chahiye.',
      'Shirt ki photo ke saath available options bhi dekhiye.',
    ],
    choices: [
      'Apna size aur favourite colour chun kar aage badhiye.',
      'Apna size select kijiye aur pasand ke rang par tap kijiye.',
      'Shirt ka rang aur size khud select kar sakte hain.',
      'Order se pehle colour ya size badalna ho toh yahin chun lijiye.',
    ],
    outcomes: [
      'Checkout par shirt ki details check kijiye aur delivery ke liye order bhejiye.',
      'Order mein size aur colour saath aate hain, toh packing team ko sahi shirt chunne mein aasaani hai.',
      'Delivery se pehle store ko pata hai ki kaun se rang ki shirt kis size mein pack karni hai.',
      'Order summary mein apni choice dekhiye aur delivery ki details confirm kijiye.',
    ],
    invitations: [
      'Apne clothing brand ka online store chahiye?',
      'Apni dukaan ki website banwana chahte hain?',
      'Apne collection ka store demo dekhna hai?',
      'Kapdon ke orders apni website par lena chahte hain?',
    ],
  },
};

export function copyFor(code: string, v: number[]) {
  if (!Object.hasOwn(campaigns, code) || v.length !== 6 ||
      Array.from(v).some(i => !Number.isInteger(i) || i < 0 || i > 3)) {
    throw Error('Invalid campaign selection');
  }
  const c = campaigns[code];
  const hook = c.hooks[v[0]];
  const message = c.solutions[v[1]];
  const cta = 'DM ' + c.keyword;
  const caption = [
    hook,
    message,
    c.examples[v[2]] + ' ' + c.choices[v[3]],
    c.outcomes[v[4]],
    c.invitations[v[5]] + ' @trycorane ko “' + c.keyword + '” likhkar DM karein.',
    c.tags + ' #Trycorane',
  ].join('\n\n');
  return { hook, message, cta, caption };
}
