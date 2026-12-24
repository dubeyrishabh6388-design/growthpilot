// BR-010 FR-SOC-01 RULE-01/04/05
import { useEffect, useState } from 'react';
import { api } from '../services/apiClient';

const drafts = [
  {
    "code": "property",
    "category": "Marketing",
    "topic": "Property ads",
    "caption": "Pune mein 2 BHK ₹80 lakh\n\nAd mein price, location aur size saath dikhayein. Phir interested buyers se site visit ka time poochhein.\n\nApne business ki marketing ke liye @trycorane ko “HOME” DM karein.\n\n#RealEstateMarketing #PropertyAds #LeadGeneration #Trycorane"
  },
  {
    "code": "checkout",
    "category": "Website development",
    "topic": "Online store",
    "caption": "₹900 ke shoes. Bill ₹1,100?\n\nDelivery fee payment se pehle dikh rahi hai? Apni website ka link bhejiye.\n\nApni website ke liye @trycorane ko “CART” DM karein.\n\n#EcommerceWebsite #CheckoutDesign #OnlineStore #Trycorane"
  },
  {
    "code": "lunch",
    "category": "Marketing",
    "topic": "Restaurant ads",
    "caption": "Lunch mein khaali tables?\n\nLunch se pehle aas-paas ke offices ko aaj ka menu aur table booking ka option dikhaiye.\n\nApne business ki marketing ke liye @trycorane ko “MENU” DM karein.\n\n#RestaurantMarketing #LocalAds #TableBooking #Trycorane"
  },
  {
    "code": "wedding",
    "category": "Website development",
    "topic": "Photo portfolio",
    "caption": "Photos pasand hain. Date free hai?\n\nWedding photographer ki website par portfolio ke baad date aur call booking ka option rakhiye.\n\nApni website ke liye @trycorane ko “DATE” DM karein.\n\n#PhotographyWebsite #WeddingPhotography #BookingWebsite #Trycorane"
  },
  {
    "code": "coaching",
    "category": "Marketing",
    "topic": "Lead follow-up",
    "caption": "Demo class khatam. Ab kya bhejein?\n\nCoaching demo ke baad interested students ko ek solved example aur practice question bhejiye.\n\nApne business ki marketing ke liye @trycorane ko “CLASS” DM karein.\n\n#EducationMarketing #LeadNurturing #CoachingClasses #Trycorane"
  },
  {
    "code": "hotel",
    "category": "Website development",
    "topic": "Hotel bookings",
    "caption": "Manali mein room. Teen log hain.\n\nGuest count ke saath extra bed aur room ka total dikhaiye. Direct booking ki baat wahin se shuru hoti hai.\n\nApni website ke liye @trycorane ko “HOTEL” DM karein.\n\n#HotelWebsite #TravelTech #DirectBooking #Trycorane"
  },
  {
    "code": "paint",
    "category": "Marketing",
    "topic": "Home services",
    "caption": "Painter ka ad kaisa ho?\n\nSame angle se pehle aur baad ki photos lijiye. Ad mein quote ke liye room ki photo maangiye.\n\nApne business ki marketing ke liye @trycorane ko “PAINT” DM karein.\n\n#HomeServices #PaintingBusiness #LocalMarketing #Trycorane"
  },
  {
    "code": "sofa",
    "category": "Website development",
    "topic": "Furniture store",
    "caption": "Sofa pasand hai. Andar aayega?\n\nFurniture website par product dimensions aur doorway measurement guide saath rakhiye.\n\nApni website ke liye @trycorane ko “SOFA” DM karein.\n\n#FurnitureWebsite #ProductPage #WebDesign #Trycorane"
  },
  {
    "code": "garage",
    "category": "Marketing",
    "topic": "Local search",
    "caption": "Bike band ho gayi. Ab kya?\n\nGoogle Business Profile ko customer ki tarah khol kar phone aur directions test kijiye.\n\nApne business ki marketing ke liye @trycorane ko “MAPS” DM karein.\n\n#LocalSEO #GoogleBusinessProfile #WorkshopMarketing #Trycorane"
  },
  {
    "code": "chairs",
    "category": "Website development",
    "topic": "B2B website",
    "caption": "50 chairs chahiye. Rate kya hoga?\n\nWholesale buyers ke liye quantity, city aur delivery date ka quote form banwaiye.\n\nApni website ke liye @trycorane ko “QUOTE” DM karein.\n\n#B2BWebsite #Wholesale #WebsiteDevelopment #Trycorane"
  },
  {
    "code": "ads",
    "category": "Marketing",
    "topic": "Ad performance",
    "caption": "20 calls ya 5? Kaun jeeta?\n\nHar enquiry ka ad source aur final order note karein. Is example mein kam calls wale ad se zyada orders aaye.\n\nApne business ki marketing ke liye @trycorane ko “ADS” DM karein.\n\n#AdTracking #DigitalMarketing #LeadQuality #Trycorane"
  },
  {
    "code": "flowers",
    "category": "Website development",
    "topic": "Flower delivery",
    "caption": "Kal subah tak phool chahiye.\n\nFlorist website par payment se pehle available delivery date aur time ka option rakhiye.\n\nApni website ke liye @trycorane ko “SLOT” DM karein.\n\n#FloristWebsite #DeliverySlots #WebDevelopment #Trycorane"
  }
];

function Player({code}:{code:string}) {
  const [url,setUrl] = useState('');
  const [error,setError] = useState(false);
  useEffect(()=>{
    const request = new AbortController();
    let src = '';
    api.reviewClip(code,request.signal).then(blob=>{
      if(request.signal.aborted) return;
      if(blob.type!=='video/mp4') throw Error('Missing clip');
      src=URL.createObjectURL(blob);
      setUrl(src);
    }).catch(()=>{if(!request.signal.aborted)setError(true)});
    return ()=>{request.abort();if(src)URL.revokeObjectURL(src)};
  },[code]);
  if(error)return <p role="alert">Preview unavailable. Choose another topic and try again.</p>;
  return url ? <video className="mx-auto rounded-xl w-full max-w-[268px]" aria-label="Hindi Reel preview" src={url} controls playsInline onError={()=>setError(true)}/> : <p role="status">Loading preview…</p>;
}

export function CampaignReview(){
  const [item,setItem]=useState(drafts[0]);
  const [open,setOpen]=useState(false);
  const options=drafts.filter(d=>d.category===item.category);
  return <details className="p-4 rounded-[20px] border border-[#343640] bg-[#191B22]" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer font-bold">Founder series · 12 previews · Unscheduled</summary>
    {open && <div className="mt-4 flex flex-col gap-4">
      <p>Hindi voiceover and original music. These drafts are separate from automatic posting.</p>
      <div className="flex flex-wrap gap-2">
        {['Marketing','Website development'].map(category=><button type="button" key={category} aria-pressed={category===item.category} className={category===item.category?'primary':''}
          onClick={()=>setItem(drafts.find(d=>d.category===category)!)}>{category}</button>)}
      </div>
      <div className="flex gap-5 flex-wrap">
        <div className="min-w-0 flex-1" style={{flexBasis:260}}>
          <label className="block">Choose a topic
            <select className="block rounded-lg bg-[#111216] border border-[#343640] px-3 py-3 w-full my-3" value={item.code} onChange={e=>setItem(options.find(d=>d.code===e.target.value)!)}>
              {options.map(d=><option value={d.code} key={d.code}>{d.topic}</option>)}
            </select>
          </label>
          <h3>INSTAGRAM CAPTION</h3>
          <p className="whitespace-pre-line mt-3" lang="hi-Latn">{item.caption}</p>
        </div>
        <div className="min-w-0 mx-auto" style={{flexBasis:268}}><Player key={item.code} code={item.code}/></div>
      </div>
    </div>}
  </details>;
}
