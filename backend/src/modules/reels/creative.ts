// BR-010/015 FR-SOC-01 RULE-01/04/05
// Owner-authorized Trycorane editorial library. Examples illustrate UX patterns,
// never customer endorsements, sales claims, prices or invented search volumes.
type Series = {
  keyword: string;
  tags: string;
  // Each row is a business context with five concrete searches or choices.
  examples: string[];
  // Specific problem | action | a second check to demonstrate in the caption.
  tips: string[];
};

const series: Series[] = [
  {
    keyword: 'Ecommerce website design',
    tags: '#EcommerceTips #OnlineStore',
    examples: [
      'Shoe store|Running shoes|Leather boots|Slip-ons|Gym shoes|Kids sandals',
      'Bookshop|Mystery novel|Travel guide|Board book|Art journal|Comic book',
      'Bag store|Canvas tote|Laptop bag|Gym bag|Mini sling|School bag',
      'Tea brand|Masala chai|Green tea|Oolong tea|Mint tea|Ginger tea',
      'Pet store|Cat bed|Dog leash|Chew toy|Pet brush|Food bowl',
      'Gift shop|Photo frame|Gift hamper|Desk clock|Key ring|Coffee mug',
      'Home decor|Cotton rug|Table lamp|Wall art|Cushion cover|Floor vase',
      'Sports shop|Yoga mat|Cricket bat|Tennis ball|Swim cap|Jump rope',
      'Kids store|Toy train|Puzzle set|Building kit|Doll house|Toy car',
      'Furniture|Study table|Desk chair|Book shelf|Side table|Shoe rack',
      'Plant shop|Bamboo pot|Jade plant|Plant stand|Herb kit|Watering can',
      'Art store|Sketch pad|Paint set|Brush set|Ink pen|Canvas board',
      'Tech store|USB hub|Power bank|Webcam|Tripod|Earbuds',
      'Kitchenware|Steel pan|Lunch box|Travel flask|Chopping mat|Spice rack',
      'Bike shop|Cycle bell|Tail light|Bottle cage|Hand pump|Bike lock',
      'Clothing|Polo tee|Denim jacket|Linen shirt|Hoodie|Track pants'
    ],
    tips: [
      'Photo se size clear nahi?|Product ko ruler ya haath ke saath dikhao.|Photo ke paas dimensions aur unit bhi likho.',
      'Delivery kab hogi?|PIN code dalte hi expected delivery dikhao.|Invalid PIN par buyer ko code edit karne do.',
      'Cart mein extra bill?|Product page par hi delivery fee ka estimate do.|Cart aur payment screen ke totals compare karo.',
      'Return policy kahan hai?|Buy button ke paas return rules ki link do.|Apni actual return window aur exceptions saaf likho.',
      'Stock khatam hai?|Sold out item par similar products dikhao.|Alternatives ko same use aur budget ke hisaab se chuno.',
      'Search mein kuch nahi mila?|Common spelling mistakes ko search mein test karo.|Zero results par relevant category kholo.',
      'Cart edit karna mushkil?|Quantity ke paas plus aur minus buttons do.|Quantity badalne par subtotal bhi update hona chahiye.',
      'Item galti se hata diya?|Remove ke baad Undo ka option do.|Restore karke quantity aur selected option check karo.',
      'Checkout par login kyun?|Guest checkout ko login ke paas rakho.|Account banane ka option order ke baad bhi de sakte ho.',
      'Coupon code nahi mila?|Coupon field ko optional link mein rakho.|Bina coupon ke checkout complete karke dekho.',
      'Product ka naam vague hai?|Title mein product type aur key feature likho.|Internal SKU ko headline ki jagah details mein rakho.',
      'Photos load nahi hui?|Har useful photo ka short alt text likho.|Photo mein jo alag dikh raha hai, wahi describe karo.',
      'Compare kaise karein?|Do products ke specs same units mein dikhao.|Price aur key differences ko ek saath padho.',
      'Filter phir lagana pada?|Back dabane par filters aur scroll position bachao.|Product khol kar list par wapas jao aur test karo.',
      'Payment fail ho gayi?|Retry se pehle payment status verify karo.|Pending payment par dobara pay karne ko mat bolo.',
      'Order hua ya nahi?|Success page par order ID aur next step likho.|Order support link ko ID ke paas rakho.',
      'Reviews kaise chunein?|Verified reviews mein photo filter add karo.|Sirf asli purchase records par verified label lagao.',
      'Wishlist kho gayi?|Saved items ke liye clear shortcut do.|Page refresh karke check karo ki item abhi bhi saved hai.'
    ]
  },
  {
    keyword: 'Online booking website',
    tags: '#BookingSystem #ServiceBusiness',
    examples: [
      'Salon|Haircut|Blow dry|Hair spa|Beard trim|Nail art',
      'Gym|Trial class|Core session|Boxing class|Gym tour|Spin class',
      'Photo studio|Headshots|Family shoot|Baby shoot|Food shoot|Team shoot',
      'Yoga studio|Chair yoga|Power yoga|Yoga basics|Breathwork|Group yoga',
      'Music school|Piano class|Guitar class|Vocal class|Drum lesson|Flute class',
      'Sports club|Tennis court|Swim lane|Squash court|Cricket net|Pool table',
      'Art studio|Clay class|Oil painting|Sketch class|Printmaking|Craft class',
      'Dance school|Salsa class|Hip hop|Kathak class|Zumba class|Ballet class',
      'Coworking|Meeting room|Hot desk|Day office|Podcast room|Team cabin',
      'Car service|Oil change|Car wash|Wheel check|AC service|Seat cleaning',
      'Pet care|Dog bath|Cat grooming|Pet sitting|Nail trim|Dog walk',
      'Tutor|Math lesson|Exam prep|Hindi class|Coding class|Science lab',
      'Cooking class|Bread basics|Cake icing|Pasta class|Sushi class|Baking demo',
      'Tours|Food walk|City tour|Boat ride|Museum tour|Nature walk',
      'Film studio|Voiceover|Screen test|Rehearsal|Video shoot|Edit session',
      'Workshop|Pottery|Calligraphy|Book binding|Candle making|Print design'
    ],
    tips: [
      'Slot kitna lamba hai?|Start aur end time dono dikhao.|Duration mein setup time included hai ya nahi, batao.',
      'Slot full hai?|Unavailable slot ke paas next opening dikhao.|Customer ko poora calendar dubara scan na karna pade.',
      'Booking ke baad kya?|Confirmation mein calendar link do.|Calendar event mein address aur contact check karo.',
      'Galat time select hua?|Confirm button ke upar booking summary dikhao.|Date aur time ko alag line par rakho.',
      'Plans samajh nahi aaye?|Har option mein kya included hai, saaf likho.|Add-ons ko base price se alag dikhao.',
      'Slot change karna hai?|Confirmation mein reschedule link do.|Change hone par purane reminder ko bhi update karo.',
      'Booking charge kitna hai?|Advance aur baaki payment alag dikhao.|Final total ko confirm button ke paas rakho.',
      'Calendar confusing hai?|Date ke saath weekday ka naam likho.|Month change karke selected date check karo.',
      'Time zone clear hai?|Slot ke saath local time zone dikhao.|Confirmation aur calendar mein same time verify karo.',
      'Do bookings ek slot par?|Confirm karte waqt availability phir check karo.|Do devices par same slot select karke test karo.',
      'Booking beech mein chhodi?|Pehle free slots dikhao, phir contact form.|Slot dekhne ke liye phone number compulsory mat rakho.',
      'Kahan pahunchna hai?|Confirmation mein directions link do.|Map pin ko actual entrance se match karo.',
      'Cancellation ka rule?|Booking se pehle cancellation terms dikhao.|Refund conditions ko readable text mein rakho.',
      'Kaun sa option chuna tha?|Selected service ka naam har step par dikhao.|Back karne par selection preserve karo.',
      'Calendar ek hi rang ka hai?|Available aur full slots ko text labels do.|Sirf green aur red colour par depend mat karo.',
      'Reminder chahiye?|Opt-in ke saath reminder channel choose karne do.|Customer ko reminder band karne ka option do.',
      'Last slot bhi chala gaya?|Waitlist ke liye optional signup do.|Waitlist aur confirmed booking ke messages alag rakho.',
      'Booking edit karni hai?|Summary mein har choice ke paas Edit link do.|Ek field edit karne par baaki details nahi mitni chahiye.'
    ]
  },
  {
    keyword: 'Local SEO',
    tags: '#LocalSearch #SmallBusiness',
    examples: [
      'Bakery|Custom cake|Bento cake|Sourdough|Cupcakes|Gift cookies',
      'Florist|Rose bouquet|Bridal flowers|Orchid basket|Flower box|Event decor',
      'Repair shop|Phone repair|Screen repair|Battery swap|Laptop repair|Tablet repair',
      'Print shop|Flyers|Posters|Name cards|Banner print|T-shirt print',
      'Tailor|Suit fitting|Alterations|Shirt fitting|Blouse design|Zip repair',
      'Cafe|Cold brew|Breakfast|Sandwich|Coffee beans|Iced latte',
      'Gift studio|Custom mug|Engraving|Name plate|Photo book|Gift wrap',
      'Hardware shop|Paint tools|Door hinges|Cabinet locks|Door handles|Wall hooks',
      'Sweet shop|Kaju katli|Laddoo box|Barfi|Festival box|Rasgulla',
      'Optical shop|Sunglasses|Lens fitting|Frame repair|Kids frames|Reading specs',
      'Dry cleaner|Suit cleaning|Curtain wash|Steam ironing|Shoe cleaning|Carpet wash',
      'Bike garage|Tyre repair|Chain repair|Brake service|Bike wash|Seat repair',
      'Jewellery|Custom rings|Gold chain|Silver studs|Bracelet|Ring sizing',
      'Music store|Guitar repair|Violin strings|Keyboard|Guitar picks|Music stands',
      'Frame shop|Canvas print|Print mount|Photo print|Wall frames|Poster frame',
      'Stationery|Art supplies|Exam kits|School bags|Notebooks|File folders'
    ],
    tips: [
      'Google par shop nahi milti?|Shop name aur area ko page title mein rakho.|Har branch ka title unique rakho.',
      'Address match karta hai?|Website aur Google Business Profile compare karo.|Phone aur address mein differences fix karo.',
      'Shop abhi khuli hai?|Contact page par updated opening hours do.|Holiday hours bhi verify karo.',
      'Customer raasta bhool gaya?|Directions button ko address ke paas rakho.|Phone par map khol kar pin check karo.',
      'Local search kaise karein?|Service aur actual locality ko heading mein likho.|Locality ka naam naturally use karo.',
      'Kaunsi branch sahi hai?|Har branch ko apna contact page do.|Branch ki asli photos aur address add karo.',
      'Phone number copy karna pada?|Number par tap se call ka option do.|Mobile par country code bhi test karo.',
      'Customer kya poochte hain?|Real enquiries se FAQ section banao.|Sabse common question ka seedha jawab likho.',
      'Photos purani hain?|Storefront ki current photo dikhao.|Signboard photo mein readable rakho.',
      'Nearby landmark hai?|Address ke neeche walking directions do.|Landmark se distance verify karo.',
      'Search result unclear hai?|Page description mein local offer explain karo.|Opening line mein product aur area likho.',
      'Page tak kaise pahunche?|Homepage se local page ko direct link do.|Link ka label location ke naam par rakho.',
      'WhatsApp par kya likhein?|Chat link mein item ka naam prefill karo.|Send karne se pehle text edit karne do.',
      'Feedback lena hai?|Real customers ko honest review link do.|Rating ke badle gift offer mat karo.',
      'Local photos missing hain?|Gallery mein real work examples add karo.|Customer photo se pehle permission lo.',
      'Enquiry kahan se aayi?|Profile website link par UTM tags lagao.|Analytics mein source verify karo.',
      'Similar names ka confusion?|Logo ke paas business name text mein do.|Photo ke andar hi naam mat chhodo.',
      'Search mein page missing hai?|Search Console mein page URL inspect karo.|Indexing status aur canonical URL dekho.'
    ]
  }
];

const prompts = ['Save this tip','Team ko bhejo','Khud test karo','Phone par dekho','Try this fix','Isko aaj check karo','Team ke saath test karo','Quick audit karo','Checklist mein jodo','Agli update mein try karo','Website check karo','Example save karo'];
const angles = ['Quick check','UX tip','Audit','Try this','Fix','Design tip','Test','Pro tip'];
const checks = [
  'Phone par @ ko search karo. Kya agla step bina help ke samajh aata hai?',
  '@ ka page kisi naye visitor ko dikhao. Woh sabse pehle kahan tap karta hai?',
  'Imagine karo ki aapko @ chahiye. Page par pehla sawaal kya hoga?',
  'Apni website par @ dhoondo. Jahan rukna pada, us step ko note karo.',
  '@ ka link kisi teammate ko bhejo. Bina instructions ke unka experience dekho.',
  '@ ka page chhoti screen par kholo. Zaroori details padhne ke liye zoom karna pada?',
  'Ek baar @ ka page logged out hokar dekho. Naye customer ko kya dikhta hai?',
  '@ ke liye mobile aur desktop dono par same task try karo. Kahan zyada taps lage?'
];
// Walk all sectors before repeating a tip. Both strides are coprime to
// their respective list sizes. Extra passes vary the editorial angle.
// The audio bank and the mobile previews follow this exact order. Never substitute an unrelated take.
const spokenTopics=series.flatMap(group=>group.tips.map(row=>row.split('|')[0]));
export function narration(hook:string,cta:string){
  const problem=hook.split(' / ')[1];
  const voice=spokenTopics.indexOf(problem),outro=prompts.indexOf(cta);
  if(voice<0||outro<0)throw Error('No matching automatic narration');
  let seed=0;
  for(const c of hook+cta)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  return {voice,outro,seed};
}

export function creative(index:number){
  if(!Number.isSafeInteger(index)||index<0) throw Error('Invalid creative index');
  const bucket=index%series.length;
  const {tips,examples,keyword,tags}=series[bucket];
  const n=Math.floor(index/series.length);
  const pass=Math.floor(n/tips.length);
  const topic=(n*7+Math.floor(pass/16))%tips.length;
  const example=(topic*5+pass*7)%examples.length;
  const [business,...items]=examples[example].split('|');
  const cycle=Math.floor(pass/examples.length);
  const item=items[(cycle+topic+example)%items.length];
  const [problem,action,detail]=tips[topic].split('|');
  const round=Math.floor(cycle/items.length);
  const angle=angles[(round+topic+cycle+example+bucket*3)%angles.length];
  const prompt=prompts[(round+topic+pass+cycle+bucket*5)%prompts.length];
  const hook=item+' / '+problem;
  const message=action.length+detail.length<100 ? action+' '+detail : action;
  const cta=prompt;
  const intro=business+' | '+keyword+' | '+angle;
  const check=checks[(topic+round+example+bucket)%checks.length].replace('@','"'+item+'"');
  const tag=item.split(/[ -]/).map(word=>word.charAt(0).toUpperCase()+word.slice(1)).join('');
  const caption=[
    problem+'\n'+intro,
    check,
    action+' '+detail,
    prompt+'. '+['Apne store ke liye @trycorane ko DM karo.','Booking website ke liye @trycorane ko DM karo.','Local business ki website ke liye @trycorane ko DM karo.'][bucket],
    tags+' #'+tag+' #Trycorane'
  ].join('\n\n');
  return {hook,message,cta,caption};
}
