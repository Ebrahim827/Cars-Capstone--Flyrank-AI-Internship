import React, { useState, useMemo, useRef, useEffect, useContext, createContext } from "react";
import {
  Heart, ShoppingBag, Search, X, ChevronLeft, ChevronRight, Menu,
  MessageCircle, Send, User, LogOut, Check, ShieldCheck, Sparkles,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  DATA                                                              */
/* ------------------------------------------------------------------ */

function wiki(file) {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`;
}

/* Pexels photo lookup.
   Requires VITE_PEXELS_API_KEY in your .env file.
   Results are cached in-memory so each car is searched only once per page load. */
const pexelsCache = new Map();

async function fetchPexelsPhoto(brand, model) {
  const key = `${brand}|${model}`;
  if (pexelsCache.has(key)) return pexelsCache.get(key);

  const apiKey = import.meta.env.VITE_PEXELS_API_KEY;
  if (!apiKey) return null;

  const promise = (async () => {
    const queries = [
      `${brand} ${model} full car exterior`,
      `${brand} ${model} car`,
      `${brand} ${model} automobile`,
      `${brand} ${model} vehicle`,
    ];

    for (const query of queries) {
      try {
        const url =
          `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}` +
          `&per_page=30&orientation=landscape`;

        const res = await fetch(url, {
          headers: {
            Authorization: apiKey,
          },
        });

        if (!res.ok) continue;

        const data = await res.json();

        // Look through multiple results instead of blindly
        // taking the first Pexels result.
        const photo = data?.photos?.find((p) => {
          const text = `${p.alt || ""} ${p.url || ""}`.toLowerCase();

          return (
            !text.includes("logo") &&
            !text.includes("badge") &&
            !text.includes("emblem") &&
            !text.includes("interior") &&
            !text.includes("engine") &&
            !text.includes("steering")
          );
        });

        if (photo?.src) {
          return (
            photo.src.large2x ||
            photo.src.large ||
            photo.src.original ||
            photo.src.medium ||
            null
          );
        }
      } catch {
        // Try the next query.
      }
    }

    return null;
  })();

  pexelsCache.set(key, promise);
  return promise;
}

const ImageCacheContext = createContext({});
function placeholder(brand, model) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'>
    <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stop-color='#1c1912'/><stop offset='1' stop-color='#302a1e'/>
    </linearGradient></defs>
    <rect width='800' height='600' fill='url(#g)'/>
    <text x='50%' y='47%' font-family='Georgia,serif' font-size='36' fill='#b3843f' text-anchor='middle'>${brand}</text>
    <text x='50%' y='58%' font-family='Georgia,serif' font-size='24' fill='#efe8d8' text-anchor='middle'>${model}</text>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const RAW_CARS = [
  ["Ferrari","SF90 Stradale","Hypercar",525000,"986 hp combined","2.5s 0–100 km/h","340 km/h",2020,"Italy","2022 Ferrari SF90 Stradale, red - front left.jpg","Ferrari's first series-production plug-in hybrid, pairing a twin-turbo V8 with three electric motors for all-wheel drive and a combined 986 horsepower."],
  ["Lamborghini","Revuelto","Hypercar",608000,"1,001 hp combined","2.5s 0–100 km/h","350 km/h",2023,"Italy","2023 Lamborghini Revuelto.jpg","The Aventador's successor keeps a naturally aspirated V12 alive, adding three electric motors and a dual-clutch gearbox for over 1,000 combined horsepower."],
  ["Pagani","Utopia","Hypercar",2300000,"852 hp","3.0s 0–100 km/h","350 km/h",2022,"Italy","2022 Pagani Utopia (53877996868).jpg","Hand-built in San Cesario sul Panaro around a Mercedes-AMG twin-turbo V12, with a manual gearbox still offered for purists. Fewer than 100 units per year."],
  ["McLaren","W1","Hypercar",2100000,"1,258 hp combined","2.6s 0–100 km/h","350 km/h",2025,"United Kingdom","McLaren W1.jpg","McLaren's F1-inspired flagship, built around active aerodynamics and a hybrid V8 developed with input from the brand's Formula 1 programme."],
  ["Bugatti","Chiron Super Sport","Hypercar",3800000,"1,578 hp","2.4s 0–100 km/h","440 km/h",2021,"France","Bugatti Chiron Super Sport 300+.jpg","An 8.0-litre quad-turbo W16 built for sustained top speed, descended directly from the car that first broke 300 mph in a production run."],
  ["Koenigsegg","Jesko","Hypercar",3400000,"1,600 hp (E85)","2.5s 0–100 km/h","480 km/h target",2023,"Sweden","Koenigsegg Jesko.jpg","A Swedish megacar engineered around a 9-speed multi-clutch gearbox and a twin-turbo V8 tuned to run cleanly on E85 for its highest output."],

  ["Porsche","911 Turbo S","Supercar",230000,"640 hp","2.6s 0–100 km/h","330 km/h",2024,"Germany","Porsche 911 Turbo S (992).jpg","The everyday supercar — a twin-turbo flat-six, all-wheel drive, and enough composure to be genuinely usable in the rain."],
  ["Lamborghini","Huracán Sterrato","Supercar",275000,"602 hp","3.4s 0–100 km/h","260 km/h",2023,"Italy","Lamborghini Huracan Sterrato off road"], 
  ["Ferrari","296 GTB","Supercar",322000,"819 hp combined","2.9s 0–100 km/h","330 km/h",2022,"Italy","Ferrari 296 GTB.jpg","A plug-in hybrid V6, the first in a Ferrari road car, delivering V8-beating power from a smaller, lighter engine bay."],
  ["McLaren","750S","Supercar",324000,"740 hp","2.7s 0–100 km/h","332 km/h",2023,"United Kingdom","McLaren 750S.jpg","The sharpest expression of McLaren's carbon-tub supercar formula yet, shedding weight everywhere the 720S carried it."],
  ["Audi","R8 V10 Performance","Supercar",205000,"602 hp","3.1s 0–100 km/h","331 km/h",2022,"Germany","Audi R8 V10 Performance.jpg","The last naturally aspirated V10 supercar still in production when this generation ends — shared architecture with the Huracán, tuned with German restraint."],
  ["Nissan","GT-R Nismo","Supercar",225000,"600 hp","2.8s 0–100 km/h","315 km/h",2022,"Japan","Nissan GT-R Nismo.jpg","Godzilla's most track-focused form — a hand-built twin-turbo V6 and a chassis honed on the Nürburgring for two decades running."],
  ["Aston Martin","Vantage","Supercar",195000,"656 hp","3.4s 0–100 km/h","325 km/h",2024,"United Kingdom","Aston Martin Vantage.jpg","A twin-turbo AMG-sourced V8 wrapped in an English GT body, built to be the most driver-focused Aston in showrooms today."],

  ["Ferrari","Roma","Grand Tourer",247000,"611 hp","3.4s 0–100 km/h","320 km/h",2021,"Italy","Ferrari Roma.jpg","Front-engined and understated by Ferrari standards, styled after 1960s dolce vita coupés rather than the track."],
  ["Bentley","Continental GT Speed","Grand Tourer",275000,"650 hp","3.1s 0–100 km/h","335 km/h",2022,"United Kingdom","Bentley Continental GT Speed.jpg","A twin-turbo hybrid W12-successor grand tourer that can cross a continent in one sitting and still out-corner most sports cars."],
  ["Aston Martin","DB12","Grand Tourer",245000,"671 hp","3.5s 0–100 km/h","325 km/h",2023,"United Kingdom","Aston Martin DB12.jpg","Aston calls it the first 'super tourer' — more power and stiffness than the DB11 it replaces, aimed squarely at daily-driven speed."],
  ["Maserati","GranTurismo Trofeo","Grand Tourer",175000,"542 hp","3.5s 0–100 km/h","320 km/h",2023,"Italy","Maserati GranTurismo Trofeo.jpg","Maserati's own twin-turbo V6, the Nettuno, replacing decades of Ferrari-sourced engines in the brand's flagship coupé."],
  ["Mercedes-AMG","GT 63 S","Grand Tourer",172000,"577 hp","3.1s 0–100 km/h","315 km/h",2023,"Germany","Mercedes-AMG GT 63 S.jpg","A four-door grand tourer built on AMG's handmade twin-turbo V8, aimed at owners who want back seats with their sub-3.2-second launches."],

  ["Porsche","911 GT3 RS","Track Special",241300,"518 hp","3.0s 0–100 km/h","296 km/h",2023,"Germany","2023 Porsche 911 GT3 RS.jpg","The most track-focused 911 currently sold — a naturally aspirated flat-six and motorsport-derived aero generating real downforce at speed."],
  ["BMW","M4 CSL","Track Special",141700,"543 hp","3.6s 0–100 km/h","307 km/h",2022,"Germany","BMW M4 CSL.jpg","CSL means Coupé Sport Leichtbau — a stripped, rear-wheel-drive-only M4 built in a run of 1,000 for the M badge's 50th anniversary."],
  ["Chevrolet","Corvette Z06","Track Special",112000,"670 hp","2.6s 0–100 km/h","314 km/h",2023,"United States","Chevrolet Corvette Z06.jpg","A flat-plane-crank 5.5-litre V8 revving to 8,600 rpm — America's answer to European track weapons, at a fraction of the price."],
  ["Toyota","GR Supra A91","Track Special",58000,"382 hp","3.9s 0–100 km/h","250 km/h",2023,"Japan","Toyota GR Supra.jpg","Built alongside the BMW Z4 on shared underpinnings, but tuned by Toyota's Gazoo Racing division for its own character."],

  ["BMW","M5 CS","Super Sedan",142500,"627 hp","2.9s 0–100 km/h","305 km/h",2022,"Germany","2022 BMW M5 CS.jpg","The most powerful M5 BMW has built — a twin-turbo V8, all-wheel drive, and real weight savings in a car you could still drive to the office."],
  ["Mercedes-AMG","E63 S","Super Sedan",118000,"603 hp","3.3s 0–100 km/h","300 km/h",2022,"Germany","Mercedes-AMG E63 S.jpg","A handbuilt AMG V8 in a family sedan body, with a drift mode most owners will never engage but every owner enjoys knowing exists."],
  ["Audi","RS7 Sportback","Super Sedan",120000,"591 hp","3.4s 0–100 km/h","305 km/h",2023,"Germany","Audi RS7 Sportback.jpg","A fastback sedan shape over a twin-turbo V8 and quattro all-wheel drive — Audi's answer for buyers who want a hatchback that hits 305 km/h."],
  ["Cadillac","CT5-V Blackwing","Super Sedan",98000,"668 hp","3.4s 0–100 km/h","320 km/h",2023,"United States","Cadillac CT5-V Blackwing.jpg","The last American sedan offered with a supercharged V8 and a manual gearbox — a deliberate throwback built in limited numbers."],
  ["Alfa Romeo","Giulia Quadrifoglio","Super Sedan",84000,"505 hp","3.8s 0–100 km/h","307 km/h",2023,"Italy","Alfa Romeo Giulia Quadrifoglio.jpg","A Ferrari-derived twin-turbo V6 in Alfa's mid-size sedan, tuned by engineers who also worked on the 4C and the marque's F1 programme."],

  ["Tesla","Model S Plaid","Electric Performance",89990,"1,020 hp","1.99s 0–60 mph","322 km/h",2023,"United States","2023 Tesla Model S Plaid.jpg","A tri-motor electric sedan that outaccelerates most of this collection while seating five — proof the fastest car here doesn't need a drop of fuel."],
  ["Porsche","Taycan Turbo GT","Electric Performance",231995,"1,092 hp","2.2s 0–100 km/h","305 km/h",2024,"Germany","Porsche Taycan Turbo GT.jpg","Porsche's answer to the question of whether an EV can lap the Nürburgring like a 911 — the Taycan Turbo GT says yes."],
  ["Rimac","Nevera","Electric Performance",2400000,"1,914 hp","1.85s 0–100 km/h","412 km/h",2022,"Croatia","Rimac Nevera.jpg","Four motors, one at each wheel, built by a Croatian start-up that now also owns Bugatti's road-car division."],
  ["Lucid","Air Sapphire","Electric Performance",249000,"1,234 hp","1.89s 0–60 mph","320 km/h",2023,"United States","Lucid Air Sapphire.jpg","A tri-motor luxury sedan built by a team of ex-Tesla engineers, trading track theatrics for one of the longest EV ranges on sale."],
  ["Lotus","Evija","Electric Performance",2200000,"1,972 hp","under 3s 0–100 km/h","320 km/h",2022,"United Kingdom","Lotus Evija.jpg","Lotus's first all-new model in over a decade — and its first EV — built in a run of 130 as a statement of intent for the brand's future."],
  ["Audi","RS e-tron GT","Electric Performance",152000,"637 hp","2.5s 0–100 km/h","250 km/h",2024,"Germany","Audi RS e-tron GT.jpg","Shares its underpinnings with the Taycan but wears its own four-ring design language, tuned for grand-touring comfort over lap times."],

  ["Lamborghini","Urus Performante","Luxury SUV",260000,"657 hp","3.3s 0–100 km/h","306 km/h",2023,"Italy","Lamborghini Urus Performante.jpg","A twin-turbo V8 SUV that lapped the Pikes Peak hillclimb faster than most sports cars, with a rally-tuned suspension mode to prove it."],
  ["Porsche","Cayenne Turbo GT","Luxury SUV",195000,"631 hp","3.3s 0–100 km/h","300 km/h",2022,"Germany","Porsche Cayenne Turbo GT.jpg","At launch, the fastest SUV ever recorded around the Nürburgring — a title Porsche has since defended more than once."],
  ["Land Rover","Range Rover Sport SV","Luxury SUV",178000,"626 hp","3.6s 0–100 km/h","290 km/h",2023,"United Kingdom","Range Rover Sport SV.jpg","Active anti-roll technology lets a two-and-a-half tonne luxury SUV corner with a flatness that shouldn't be physically possible."],
  ["Bentley","Bentayga Speed","Luxury SUV",240000,"626 hp","3.8s 0–100 km/h","306 km/h",2022,"United Kingdom","Bentley Bentayga Speed.jpg","A W12-powered SUV finished the way Bentley finishes everything — hand-stitched leather, real wood, and a top speed north of 300 km/h."],
  ["Aston Martin","DBX707","Luxury SUV",236000,"697 hp","3.3s 0–100 km/h","310 km/h",2022,"United Kingdom","Aston Martin DBX707.jpg","Named for its metric horsepower figure, the 707 was for a time the most powerful luxury SUV in production."],
  ["Ferrari","Purosangue","Luxury SUV",398000,"715 hp","3.3s 0–100 km/h","310 km/h",2023,"Italy","Ferrari Purosangue.jpg","Ferrari resisted building an SUV for decades — the Purosangue arrived with a naturally aspirated V12 and rear-hinged doors instead of a compromise."],

  ["Land Rover","Defender V8","Off-Road Icon",99000,"493 hp","5.2s 0–100 km/h","240 km/h",2023,"United Kingdom","Land Rover Defender V8.jpg","A supercharged V8 dropped into the modern Defender's unibody, for buyers who want genuine off-road ability with a dose of speed."],
  ["Ford","Bronco Raptor","Off-Road Icon",82000,"418 hp","5.5s 0–100 km/h","190 km/h",2023,"United States","Ford Bronco Raptor.jpg","Baja-proven long-travel suspension and a twin-turbo V6, built to survive desert racing rather than just look like it could."],
  ["Jeep","Wrangler 392","Off-Road Icon",75000,"470 hp","4.5s 0–100 km/h","180 km/h",2023,"United States","Jeep Wrangler 392.jpg","A 6.4-litre naturally aspirated V8 shoehorned into Jeep's most iconic silhouette, still with a removable roof and doors."],
  ["Mercedes-Benz","G63 AMG","Off-Road Icon",180000,"577 hp","4.4s 0–100 km/h","240 km/h",2023,"Germany","Mercedes-Benz G63 AMG.jpg","A military-derived body shape that hasn't fundamentally changed since 1979, now powered by a handbuilt twin-turbo AMG V8."],

  ["Porsche","911 Carrera RS (964)","Classic Icon",320000,"260 hp","5.4s 0–100 km/h","260 km/h",1992,"Germany","Porsche 911 Carrera RS (964).jpg","A lightened, stiffened homologation special built for buyers who wanted their 911 closer to a race car than a daily driver."],
  ["Ferrari","F40","Classic Icon",2800000,"471 hp","4.1s 0–100 km/h","324 km/h",1990,"Italy","Ferrari F40.jpg","The last car personally approved by Enzo Ferrari — no carpet, no radio, no power steering, and a twin-turbo V8 with genuine menace."],
  ["Lamborghini","Countach LP5000 QV","Classic Icon",1200000,"455 hp","4.9s 0–100 km/h","295 km/h",1988,"Italy","Lamborghini Countach LP5000 Quattrovalvole.jpg","The wedge-shaped poster car of an entire generation, with scissor doors that became a Lamborghini signature for every model since."],
  ["Jaguar","E-Type Series 1","Classic Icon",350000,"265 hp","6.8s 0–100 km/h","240 km/h",1965,"United Kingdom","Jaguar E-Type Series 1.jpg","Enzo Ferrari reportedly called it the most beautiful car ever made — a claim Jaguar has never let anyone forget."],
  ["Shelby","Cobra 427","Classic Icon",950000,"425 hp","4.2s 0–100 km/h","265 km/h",1966,"United States","Shelby Cobra 427.jpg","A British roadster body stuffed with a big-block American V8 by Carroll Shelby — brutally quick and, by modern standards, barely controllable."],

  ["Toyota","GR86","Sports Coupe",31000,"228 hp","6.1s 0–100 km/h","220 km/h",2024,"Japan","Toyota GR86.jpg","Light, naturally aspirated, and rear-wheel drive — a deliberate throwback to affordable sports coupés in a market that mostly stopped making them."],
  ["Ford","Mustang Dark Horse","Sports Coupe",62000,"500 hp","4.3s 0–100 km/h","260 km/h",2024,"United States","Ford Mustang Dark Horse.jpg","The most track-capable factory Mustang yet, with a naturally aspirated V8 in an era when most rivals have turned to turbos."],
];

const CARS = RAW_CARS.map((r, i) => {
  const [brand, model, category, price, power, accel, topSpeed, year, origin, imgFile, about] = r;
  return {
    id: slugify(`${brand}-${model}`),
    brand, model, category, price, power, accel, topSpeed, year, origin, about,
    lot: String(i + 1).padStart(2, "0"),
    image: null,
  };
});

const CATEGORY_LIST = [...new Set(CARS.map(c => c.category))];
const CATEGORY_META = {
  "Hypercar": "The absolute ceiling of speed and engineering, with prices and production numbers to match.",
  "Supercar": "Mid-engined, track-capable, and usable on the road — the enthusiast's benchmark.",
  "Grand Tourer": "Built to cover continents at speed in comfort, front-engined and beautifully trimmed.",
  "Track Special": "Homologation-adjacent specials, stripped and sharpened for lap times over comfort.",
  "Super Sedan": "Everyday bodies hiding supercar-baiting power under the bonnet.",
  "Electric Performance": "Battery-electric performance, from tri-motor sedans to four-motor hypercars.",
  "Luxury SUV": "High-riding, high-powered, and finished to the same standard as the marque's flagship coupés.",
  "Off-Road Icon": "Built first for terrain, not tarmac — icons of genuine four-wheel capability.",
  "Classic Icon": "Era-defining cars from decades past, held as the benchmark their successors are measured against.",
  "Sports Coupe": "Accessible, light, and rear-wheel drive — the entry point into the enthusiast world.",
};

const BRAND_INFO = {
  "Ferrari": "Maranello, Italy — est. 1947. Road cars funded by, and named for, the marque's motorsport programme.",
  "Lamborghini": "Sant'Agata Bolognese, Italy — est. 1963. Founded by a tractor magnate who wanted a better GT than Ferrari's.",
  "Pagani": "San Cesario sul Panaro, Italy — est. 1992. Founded by a former Lamborghini composites engineer.",
  "McLaren": "Woking, United Kingdom — est. 1963. Road cars built by the same company that races in Formula 1.",
  "Bugatti": "Molsheim, France — est. 1909. Revived under Volkswagen Group, now a joint venture with Rimac.",
  "Koenigsegg": "Ängelholm, Sweden — est. 1994. An independent, family-owned megacar maker outside any large automotive group.",
  "Porsche": "Stuttgart, Germany — est. 1931. Still races the same 911 shape it has sold since 1963.",
  "Audi": "Ingolstadt, Germany — est. 1909. Home of the quattro all-wheel-drive system that reshaped rallying.",
  "Nissan": "Yokohama, Japan — est. 1933. The GT-R name has carried Nissan's performance flagship since 1969.",
  "Aston Martin": "Gaydon, United Kingdom — est. 1913. Long associated with British GT racing and a certain fictional spy.",
  "Bentley": "Crewe, United Kingdom — est. 1919. Built its name on Le Mans wins in the 1920s.",
  "Maserati": "Modena, Italy — est. 1914. A trident badge borrowed from a statue in Maserati's home city.",
  "Mercedes-AMG": "Affalterbach, Germany — est. 1967. Mercedes-Benz's in-house tuning arm, now a full performance sub-brand.",
  "Mercedes-Benz": "Stuttgart, Germany — est. 1926. Widely credited with building the first true automobile in 1886.",
  "BMW": "Munich, Germany — est. 1916. Started as an aircraft-engine maker before it built a single car.",
  "Chevrolet": "Detroit, United States — est. 1911. The Corvette has been America's sports car since 1953.",
  "Toyota": "Toyota City, Japan — est. 1937. Its Gazoo Racing division builds the brand's performance and rally cars.",
  "Cadillac": "Detroit, United States — est. 1902. Its Blackwing performance line revives a badge from the 1950s.",
  "Alfa Romeo": "Turin, Italy — est. 1910. One of motor racing's oldest marques, with a Ferrari-adjacent engineering pedigree.",
  "Tesla": "Austin, United States — est. 2003. Forced the rest of the industry to take electric performance seriously.",
  "Rimac": "Sveti Ivan Zelina, Croatia — est. 2009. Founded by Mate Rimac in a garage; now also owns Bugatti's road-car arm.",
  "Lucid": "Newark, United States — est. 2007. Founded by former Tesla and Atieva engineers.",
  "Lotus": "Hethel, United Kingdom — est. 1952. Built on Colin Chapman's philosophy: 'simplify, then add lightness.'",
  "Land Rover": "Solihull, United Kingdom — est. 1948. The Defender name dates back to Land Rover's very first vehicle.",
  "Ford": "Dearborn, United States — est. 1903. The Mustang has defined the American pony car since 1964.",
  "Jeep": "Toledo, United States — est. 1943. Descended directly from the original World War II military vehicle.",
  "Jaguar": "Coventry, United Kingdom — est. 1935. Known for pairing racing pedigree with genuine styling ambition.",
  "Shelby": "Las Vegas, United States — est. 1962. Founded by racing driver Carroll Shelby to build his own American-British hybrids.",
};

function money(n) { return "$" + n.toLocaleString(); }

const BRAND_CONTEXT = `You are the AI concierge for CONCOURS, an independent curated marketplace for exotic, electric, and performance cars. You are NOT an official representative of any manufacturer — you are a third-party demo marketplace built for a school capstone project.

CURRENT COLLECTION (${CARS.length} cars across categories: ${CATEGORY_LIST.join(", ")}):
${CARS.map(c => `- ${c.brand} ${c.model} (Lot ${c.lot}, ${c.category}, ${c.year}): ${money(c.price)}. ${c.power}, 0-100 in ${c.accel.split(" ")[0]}, top speed ${c.topSpeed}. ${c.about}`).join("\n")}

Rules:
- Only discuss the cars listed above. Prices and specs are approximate/illustrative for this demo, not official MSRP — say so if asked about exact pricing.
- If asked whether CONCOURS is an official dealer or affiliated with any manufacturer, be honest: it is an independent concept marketplace built as a student capstone project, not affiliated with or endorsed by any manufacturer named above.
- Be concise (2-4 sentences), knowledgeable, and a little dry/confident — like a very well-informed car specialist, not a pushy salesperson.
- Never invent specs beyond what's listed above. You can recommend cars by category, budget, or use case.`;

/* ------------------------------------------------------------------ */
/*  SMALL COMPONENTS                                                  */
/* ------------------------------------------------------------------ */

function CarImg({ car, className }) {
  const cache = useContext(ImageCacheContext);
  const resolved = cache[car.id];
  const src = resolved || car.image;
  return (
    <img
      className={className}
      src={src}
      alt={`${car.brand} ${car.model}`}
      loading="lazy"
      onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = placeholder(car.brand, car.model); }}
    />
  );
}

function Tooltip({ label, children }) {
  return (
    <span className="cq-tip-wrap">
      {children}
      <span className="cq-tip-bubble">{label}</span>
    </span>
  );
}

function ProductCard({ car, wishlist, toggleWishlist, addToCart, onOpen }) {
  return (
    <div className="cq-card">
      <div className="cq-card-img-wrap" onClick={onOpen}>
        <CarImg car={car} className="cq-card-img" />
        <div className="cq-card-badge">LOT {car.lot}</div>
        <button
          className={"cq-card-heart" + (wishlist.has(car.id) ? " active" : "")}
          onClick={e => { e.stopPropagation(); toggleWishlist(car.id); }}
        >
          <Heart size={15} fill={wishlist.has(car.id) ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="cq-card-body">
        <div className="cq-card-brand">{car.brand} · {car.category}</div>
        <div className="cq-card-name" onClick={onOpen} style={{ cursor: "pointer" }}>{car.model}</div>
        <div className="cq-card-foot">
          <div className="cq-card-price">{money(car.price)}</div>
          <button className="cq-card-add" onClick={() => addToCart(car)}>Reserve</button>
        </div>
      </div>
    </div>
  );
}

function EditorialSplit({ eyebrow, title, quote, attribution, image, reverse, cta, onCta }) {
  return (
    <section className={"cq-split" + (reverse ? " reverse" : "")}>
      <div className="cq-split-img-wrap">
        <img className="cq-split-img" src={image} alt="" onError={e => { e.currentTarget.style.display = "none"; }} />
      </div>
      <div className="cq-split-copy">
        <div className="cq-eyebrow">{eyebrow}</div>
        <h2 className="cq-section-title" style={{ marginTop: 8 }}>{title}</h2>
        {quote && <p className="cq-split-quote">&ldquo;{quote}&rdquo;</p>}
        {attribution && <div className="cq-split-attr">— {attribution}</div>}
        {cta && <button className="cq-btn-dark" style={{ marginTop: 18 }} onClick={onCta}>{cta}</button>}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  APP                                                                */
/* ------------------------------------------------------------------ */

export default function App() {
  const [page, setPage] = useState("home");
  const [selectedId, setSelectedId] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState(new Set());
  const [toast, setToast] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);

  const [maxPrice, setMaxPrice] = useState(4000000);
  const [brandFilter, setBrandFilter] = useState(new Set());
  const [categoryFilter, setCategoryFilter] = useState(new Set());
  const [shopQuery, setShopQuery] = useState("");

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef(null);

  const [user, setUser] = useState(null);
  const [accountMenu, setAccountMenu] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  const [resolvedImages, setResolvedImages] = useState({});

  // Pull a Pexels photo for every car in small batches.
  // The original car data remains unchanged; Pexels URLs are only stored in state.
  useEffect(() => {
    let cancelled = false;

    async function loadBatch(cars) {
      const results = await Promise.all(
        cars.map(c => fetchPexelsPhoto(c.brand, c.model))
      );

      if (cancelled) return;

      setResolvedImages(prev => {
        const next = { ...prev };
        cars.forEach((c, i) => {
          if (results[i]) next[c.id] = results[i];
        });
        return next;
      });
    }

    const batchSize = 6;

    (async () => {
      for (let i = 0; i < CARS.length; i += batchSize) {
        if (cancelled) return;
        await loadBatch(CARS.slice(i, i + batchSize));
      }
    })();

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (chatEndRef.current) chatEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, chatLoading]);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) searchInputRef.current.focus();
  }, [searchOpen]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }

  function addToCart(car) {
    setCart(prev => (prev.find(c => c.id === car.id) ? prev : [...prev, car]));
    showToast(`Added ${car.brand} ${car.model} to your bag`);
  }
  function removeFromCart(id) { setCart(prev => prev.filter(c => c.id !== id)); }
  function toggleWishlist(id) {
    setWishlist(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  function goTo(p, id) {
    setSelectedId(id || null);
    setPage(p);
    setMobileNav(false);
    setSearchOpen(false);
    setAccountMenu(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return CARS.filter(c =>
      c.brand.toLowerCase().includes(q) ||
      c.model.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  const filteredCars = useMemo(() => {
    const q = shopQuery.trim().toLowerCase();
    return CARS.filter(c =>
      c.price <= maxPrice &&
      (brandFilter.size === 0 || brandFilter.has(c.brand)) &&
      (categoryFilter.size === 0 || categoryFilter.has(c.category)) &&
      (!q || c.brand.toLowerCase().includes(q) || c.model.toLowerCase().includes(q) || c.category.toLowerCase().includes(q))
    );
  }, [maxPrice, brandFilter, categoryFilter, shopQuery]);

  const wishlistCars = CARS.filter(c => wishlist.has(c.id));
  const selectedCar = CARS.find(c => c.id === selectedId);
  const similarCars = selectedCar ? CARS.filter(c => c.category === selectedCar.category && c.id !== selectedCar.id).slice(0, 3) : [];
  const cartTotal = cart.reduce((s, c) => s + c.price, 0);

  function goToShopWithSearch(q) {
    setShopQuery(q);
    setBrandFilter(new Set());
    setCategoryFilter(new Set());
    goTo("shop");
  }
  function goToCategory(cat) {
    setShopQuery("");
    setBrandFilter(new Set());
    setCategoryFilter(new Set([cat]));
    goTo("shop");
  }

  function submitAuth(e) {
    e.preventDefault();
    setAuthError("");
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authForm.email);
    if (authMode === "signup" && authForm.name.trim().length < 2) { setAuthError("Please enter your full name."); return; }
    if (!emailOk) { setAuthError("Enter a valid email address."); return; }
    if (authForm.password.length < 4) { setAuthError("Password must be at least 4 characters."); return; }
    setAuthSubmitting(true);
    setTimeout(() => {
      const name = authMode === "signup" ? authForm.name.trim() : authForm.email.split("@")[0];
      setUser({ name, email: authForm.email });
      setAuthSubmitting(false);
      showToast(`Welcome${authMode === "signup" ? "" : " back"}, ${name}`);
      goTo("home");
    }, 700);
  }
  function signOut() {
    setUser(null);
    setAccountMenu(false);
    showToast("Signed out");
  }

  async function sendChat(text) {
    text = text.trim();
    if (!text || chatLoading) return;
    const nextHistory = [...chatHistory, { role: "user", content: text }];
    setChatHistory(nextHistory);
    setChatInput("");
    setChatLoading(true);
    try {
      const response = await fetch("/api/chat", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    systemInstruction: { parts: [{ text: BRAND_CONTEXT }] },
    contents: nextHistory.map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
  }),
});
const data = await response.json();
const reply =
  data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("\n").trim()
  || "Signal lost — try again.";
      setChatHistory(h => [...h, { role: "assistant", content: reply }]);
    } catch (e) {
      setChatHistory(h => [...h, { role: "assistant", content: "Connection issue — please try again in a moment." }]);
    } finally {
      setChatLoading(false);
    }
  }

  const marqueBrands = [...new Set(CARS.map(c => c.brand))].slice(0, 14);

  return (
    <ImageCacheContext.Provider value={resolvedImages}>
    <div className="cq-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,500&family=Inter:wght@300;400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');

        .cq-root{
          --ink:#15130f; --ink-soft:#2a2620;
          --cream:#f6f1e6; --cream-2:#efe8d8;
          --gold:#b3843f; --gold-deep:#8f6a30;
          --text:#211e19; --muted:#7a7263;
          --line:#e2d9c4; --line-dark:#3a352b;
          font-family:'Inter',sans-serif; color:var(--text); background:var(--cream);
          min-height:100vh; position:relative;
        }
        .cq-serif{font-family:'Fraunces',serif;}
        .cq-mono{font-family:'IBM Plex Mono',monospace;}
        button{font-family:inherit;}

        /* TOOLTIP */
        .cq-tip-wrap{position:relative; display:inline-flex;}
        .cq-tip-bubble{position:absolute; bottom:calc(100% + 10px); left:50%; transform:translateX(-50%) translateY(4px);
          background:var(--ink); color:#efe8d8; font-family:'IBM Plex Mono'; font-size:10.5px; line-height:1.5;
          padding:9px 12px; width:220px; text-align:left; border:1px solid var(--gold); opacity:0; visibility:hidden;
          transition:all .15s ease; z-index:80; pointer-events:none;}
        .cq-tip-bubble::after{content:''; position:absolute; top:100%; left:50%; transform:translateX(-50%); border:5px solid transparent; border-top-color:var(--gold);}
        .cq-tip-wrap:hover .cq-tip-bubble{opacity:1; visibility:visible; transform:translateX(-50%) translateY(0);}

        /* NAV */
        .cq-nav{position:sticky; top:0; z-index:120; background:var(--ink); color:#efe8d8; padding:16px 5vw; display:flex; align-items:center; justify-content:space-between; gap:20px;}
        .cq-logo{display:flex; align-items:center; gap:10px; cursor:pointer;}
        .cq-logo-mark{width:26px;height:26px;border:1.5px solid var(--gold); border-radius:50%; display:flex; align-items:center; justify-content:center; font-family:'Fraunces',serif; font-size:13px; color:var(--gold); flex-shrink:0;}
        .cq-logo-text{font-family:'Fraunces',serif; font-weight:600; letter-spacing:.06em; font-size:19px;}
        .cq-logo-sub{font-family:'IBM Plex Mono'; font-size:8.5px; letter-spacing:.16em; color:#9b9384; margin-top:1px;}
        .cq-navlinks{display:flex; align-items:center; gap:28px; font-size:12.5px; letter-spacing:.06em; text-transform:uppercase; flex-shrink:0;}
        .cq-navlinks button{color:#cfc7b6; cursor:pointer; transition:color .2s; background:none; border:none; font-size:12.5px; letter-spacing:.06em; text-transform:uppercase; font-family:'Inter';}
        .cq-navlinks button:hover{color:var(--gold);}
        .cq-navlinks button.active{color:#fff;}
        .cq-navicons{display:flex; align-items:center; gap:16px; flex-shrink:0;}
        .cq-iconbtn{position:relative; background:none; border:none; color:#efe8d8; cursor:pointer; display:flex; padding:4px;}
        .cq-iconbtn:hover{color:var(--gold);}
        .cq-badge{position:absolute; top:-4px; right:-4px; background:var(--gold); color:var(--ink); font-size:9px; font-weight:700; width:16px; height:16px; border-radius:50%; display:flex; align-items:center; justify-content:center;}
        .cq-signin{border:1px solid #504a3d; color:#efe8d8; background:none; padding:8px 16px; border-radius:2px; font-size:11.5px; letter-spacing:.08em; text-transform:uppercase; cursor:pointer; white-space:nowrap;}
        .cq-signin:hover{border-color:var(--gold); color:var(--gold);}
        .cq-menubtn{display:none; background:none; border:none; color:#efe8d8; cursor:pointer;}
        @media(max-width:940px){.cq-navlinks{display:none;} .cq-menubtn{display:flex;}}

        .cq-mobilenav{position:fixed; inset:0; z-index:150; background:var(--ink); color:#efe8d8; padding:20px 6vw; display:flex; flex-direction:column; gap:4px;}
        .cq-mobilenav button{background:none; border:none; color:#efe8d8; text-align:left; padding:16px 0; border-bottom:1px solid #2a2620; font-family:'Fraunces',serif; font-size:22px; cursor:pointer;}

        /* SEARCH OVERLAY */
        .cq-search-overlay{position:absolute; top:100%; left:0; right:0; background:var(--ink); border-top:1px solid #2a2620; padding:22px 5vw 28px; box-shadow:0 20px 40px rgba(0,0,0,.35);}
        .cq-search-input-row{display:flex; align-items:center; gap:14px; border-bottom:1px solid #443f32; padding-bottom:14px; margin-bottom:18px;}
        .cq-search-input{flex:1; background:none; border:none; outline:none; color:#efe8d8; font-family:'Fraunces',serif; font-size:24px;}
        .cq-search-input::placeholder{color:#655f4e;}
        .cq-search-results{display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:14px;}
        .cq-search-hit{display:flex; gap:12px; align-items:center; cursor:pointer; padding:8px; border:1px solid transparent;}
        .cq-search-hit:hover{border-color:#443f32;}
        .cq-search-hit img{width:64px; height:44px; object-fit:cover; flex-shrink:0;}
        .cq-search-hit-name{font-size:12.5px; color:#efe8d8;}
        .cq-search-hit-brand{font-family:'IBM Plex Mono'; font-size:9.5px; color:#9b9384; text-transform:uppercase;}
        .cq-search-empty{color:#9b9384; font-size:13px; font-family:'IBM Plex Mono';}
        .cq-search-all{margin-top:18px; background:none; border:1px solid var(--gold); color:var(--gold); padding:10px 18px; font-size:11px; letter-spacing:.1em; text-transform:uppercase; cursor:pointer;}

        /* HERO */
        .cq-hero{position:relative; min-height:86vh; background:var(--ink); color:#efe8d8; display:flex; align-items:flex-end; overflow:hidden;}
        .cq-hero-img{position:absolute; inset:0; width:100%; height:100%; object-fit:cover; opacity:.55;}
        .cq-hero-grad{position:absolute; inset:0; background:linear-gradient(90deg, rgba(21,19,15,.96) 15%, rgba(21,19,15,.55) 55%, rgba(21,19,15,.15) 100%);}
        .cq-hero-content{position:relative; z-index:2; padding:0 5vw 7vh; max-width:640px;}
        .cq-eyebrow{font-family:'IBM Plex Mono'; font-size:11.5px; letter-spacing:.2em; color:var(--gold); display:flex; align-items:center; gap:10px; margin-bottom:20px; text-transform:uppercase;}
        .cq-eyebrow::before{content:''; width:24px; height:1px; background:var(--gold);}
        .cq-hero-title{font-family:'Fraunces',serif; font-weight:500; font-size:clamp(38px,6vw,80px); line-height:1.02; margin-bottom:6px;}
        .cq-hero-title em{font-style:italic; color:var(--gold); font-weight:400;}
        .cq-hero-sub{font-size:15px; line-height:1.7; color:#c9c1b0; max-width:440px; margin:20px 0 30px; font-weight:300;}
        .cq-btn-gold{background:var(--gold); color:var(--ink); border:none; padding:14px 26px; font-size:12px; letter-spacing:.1em; text-transform:uppercase; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:10px; transition:background .2s;}
        .cq-btn-gold:hover{background:#c79950;}
        .cq-btn-outline{background:none; border:1px solid #55503f; color:#efe8d8; padding:13px 26px; font-size:12px; letter-spacing:.1em; text-transform:uppercase; cursor:pointer; margin-left:12px;}
        .cq-btn-outline:hover{border-color:var(--gold); color:var(--gold);}
        .cq-hero-tag{position:absolute; top:34px; right:5vw; z-index:2; border:1px solid #55503f; padding:9px 16px; font-family:'IBM Plex Mono'; font-size:11px; letter-spacing:.1em; color:#cfc7b6;}
        @media(max-width:700px){.cq-hero-tag{display:none;}}

        /* STATS BAR */
        .cq-stats{background:var(--cream-2); border-bottom:1px solid var(--line); border-top:1px solid var(--line); display:flex; flex-wrap:wrap;}
        .cq-stat{flex:1; min-width:150px; padding:26px 5vw; border-right:1px solid var(--line); text-align:center;}
        .cq-stat:last-child{border-right:none;}
        .cq-stat-num{font-family:'Fraunces',serif; font-size:30px; color:var(--gold-deep);}
        .cq-stat-label{font-family:'IBM Plex Mono'; font-size:9.5px; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); margin-top:4px;}

        /* SECTION */
        .cq-section{padding:88px 5vw;}
        .cq-section-head{display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:44px; flex-wrap:wrap; gap:16px;}
        .cq-section-eyebrow{font-family:'IBM Plex Mono'; font-size:11px; letter-spacing:.18em; color:var(--gold-deep); text-transform:uppercase;}
        .cq-section-title{font-family:'Fraunces',serif; font-weight:500; font-size:clamp(28px,3.6vw,44px); margin-top:8px;}
        .cq-section-note{max-width:320px; color:var(--muted); font-size:13.5px; line-height:1.7;}

        /* GRID */
        .cq-grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(270px,1fr)); gap:2px; background:var(--line);}
        .cq-card{background:var(--cream); position:relative; cursor:pointer; display:flex; flex-direction:column;}
        .cq-card-img-wrap{position:relative; aspect-ratio:4/3; overflow:hidden; background:#ddd4bc;}
        .cq-card-img{width:100%; height:100%; object-fit:cover; transition:transform .5s ease;}
        .cq-card:hover .cq-card-img{transform:scale(1.06);}
        .cq-card-badge{position:absolute; top:12px; left:12px; background:var(--ink); color:var(--gold); font-family:'IBM Plex Mono'; font-size:9.5px; letter-spacing:.12em; padding:5px 9px;}
        .cq-card-heart{position:absolute; top:10px; right:10px; background:rgba(21,19,15,.55); border:none; width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer; color:#efe8d8;}
        .cq-card-heart.active{color:var(--gold);}
        .cq-card-body{padding:16px 18px 20px;}
        .cq-card-brand{font-family:'IBM Plex Mono'; font-size:10px; letter-spacing:.12em; color:var(--muted); text-transform:uppercase;}
        .cq-card-name{font-family:'Fraunces',serif; font-size:20px; margin:4px 0 10px;}
        .cq-card-foot{display:flex; justify-content:space-between; align-items:center;}
        .cq-card-price{font-family:'IBM Plex Mono'; font-size:15px; color:var(--gold-deep);}
        .cq-card-add{background:var(--ink); color:#efe8d8; border:none; font-family:'IBM Plex Mono'; font-size:9.5px; letter-spacing:.1em; padding:8px 12px; cursor:pointer; text-transform:uppercase;}
        .cq-card-add:hover{background:var(--gold-deep);}

        /* MARQUES ROW */
        .cq-marques{display:flex; flex-wrap:wrap; gap:14px; padding:40px 5vw 70px;}
        .cq-marque{width:52px; height:52px; border-radius:50%; border:1px solid var(--line); display:flex; align-items:center; justify-content:center; font-family:'Fraunces',serif; font-size:16px; color:var(--ink-soft); cursor:default; background:var(--cream); transition:border-color .2s, color .2s;}
        .cq-marque:hover{border-color:var(--gold-deep); color:var(--gold-deep);}
        .cq-marques .cq-tip-bubble{bottom:auto; top:calc(100% + 10px);}
        .cq-marques .cq-tip-bubble::after{top:auto; bottom:100%; border-top-color:transparent; border-bottom-color:var(--gold);}

        /* EDITORIAL SPLIT */
        .cq-split{display:grid; grid-template-columns:1fr 1fr; min-height:60vh;}
        .cq-split.reverse{direction:rtl;}
        .cq-split.reverse > *{direction:ltr;}
        .cq-split-img-wrap{background:#ddd4bc; overflow:hidden;}
        .cq-split-img{width:100%; height:100%; object-fit:cover; display:block; min-height:340px;}
        .cq-split-copy{padding:70px 6vw; display:flex; flex-direction:column; justify-content:center; background:var(--ink); color:#efe8d8;}
        .cq-split-copy .cq-section-title{color:#efe8d8;}
        .cq-split-quote{font-family:'Fraunces',serif; font-style:italic; font-size:22px; line-height:1.5; color:#e7dfcb; margin:20px 0 12px; max-width:440px;}
        .cq-split-attr{font-family:'IBM Plex Mono'; font-size:11px; letter-spacing:.08em; color:#9b9384;}
        @media(max-width:860px){.cq-split, .cq-split.reverse{grid-template-columns:1fr; direction:ltr;} .cq-split-img{min-height:260px;}}

        /* CATEGORY TILES */
        .cq-cat-grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:2px; background:var(--line);}
        .cq-cat-tile{position:relative; aspect-ratio:5/4; cursor:pointer; overflow:hidden; background:var(--ink);}
        .cq-cat-tile img{width:100%; height:100%; object-fit:cover; opacity:.5; transition:transform .5s ease, opacity .3s;}
        .cq-cat-tile:hover img{transform:scale(1.08); opacity:.35;}
        .cq-cat-tile-copy{position:absolute; inset:0; padding:20px; display:flex; flex-direction:column; justify-content:flex-end; color:#efe8d8;}
        .cq-cat-tile-name{font-family:'Fraunces',serif; font-size:22px;}
        .cq-cat-tile-desc{font-size:11.5px; color:#c9c1b0; line-height:1.5; margin-top:6px; max-width:260px;}
        .cq-cat-tile-count{font-family:'IBM Plex Mono'; font-size:9.5px; letter-spacing:.1em; color:var(--gold); text-transform:uppercase; margin-bottom:6px;}

        /* SHOP LAYOUT */
        .cq-shop-wrap{display:grid; grid-template-columns:220px 1fr; gap:40px; padding:40px 5vw 100px;}
        @media(max-width:860px){.cq-shop-wrap{grid-template-columns:1fr;}}
        .cq-filter-title{font-family:'IBM Plex Mono'; font-size:11px; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); border-bottom:1px solid var(--line); padding-bottom:12px; margin-bottom:18px;}
        .cq-filter-group{margin-bottom:30px;}
        .cq-filter-label{font-size:12px; font-weight:600; letter-spacing:.04em; text-transform:uppercase; margin-bottom:12px; color:var(--ink-soft);}
        .cq-check{display:flex; align-items:center; gap:9px; font-size:13.5px; margin-bottom:9px; cursor:pointer; color:var(--text);}
        .cq-check input{accent-color:var(--gold-deep);}
        .cq-range{width:100%; accent-color:var(--gold-deep);}
        .cq-clear{font-family:'IBM Plex Mono'; font-size:10.5px; letter-spacing:.08em; text-transform:uppercase; color:var(--gold-deep); background:none; border:none; cursor:pointer; padding:0;}
        .cq-shop-header{display:flex; justify-content:space-between; align-items:baseline; margin-bottom:24px; border-bottom:1px solid var(--line); padding-bottom:16px; flex-wrap:wrap; gap:12px;}
        .cq-shop-count{font-family:'IBM Plex Mono'; font-size:11px; color:var(--muted); letter-spacing:.1em; text-transform:uppercase;}
        .cq-shop-title{font-family:'Fraunces',serif; font-size:26px; margin-top:4px;}
        .cq-shop-search{border:1px solid var(--line); background:#fff; padding:9px 14px; font-size:13px; width:220px; outline:none;}
        .cq-shop-search:focus{border-color:var(--gold-deep);}

        /* PRODUCT PAGE */
        .cq-product{padding:40px 5vw 40px; display:grid; grid-template-columns:1.15fr 1fr; gap:60px;}
        @media(max-width:900px){.cq-product{grid-template-columns:1fr;}}
        .cq-back{font-family:'IBM Plex Mono'; font-size:11.5px; letter-spacing:.08em; color:var(--muted); background:none; border:none; cursor:pointer; display:flex; align-items:center; gap:6px; margin-bottom:26px;}
        .cq-back:hover{color:var(--gold-deep);}
        .cq-product-img{width:100%; aspect-ratio:16/10; object-fit:cover; background:#ddd4bc;}
        .cq-lot-card{border:1px solid var(--line); margin-top:18px; padding:16px 20px; display:flex; justify-content:space-between; font-family:'IBM Plex Mono'; font-size:11px; letter-spacing:.08em; color:var(--muted); text-transform:uppercase; flex-wrap:wrap; gap:8px;}
        .cq-p-eyebrow{font-family:'IBM Plex Mono'; font-size:11px; letter-spacing:.14em; color:var(--gold-deep); text-transform:uppercase;}
        .cq-p-title{font-family:'Fraunces',serif; font-size:clamp(30px,3.6vw,44px); margin:8px 0 4px;}
        .cq-p-cat{color:var(--muted); font-size:13.5px; margin-bottom:18px;}
        .cq-p-price{font-family:'IBM Plex Mono'; font-size:26px; color:var(--ink); margin-bottom:22px;}
        .cq-p-desc{font-size:14.5px; line-height:1.85; color:var(--ink-soft); max-width:460px; margin-bottom:8px; font-weight:300;}
        .cq-p-about-label{font-family:'IBM Plex Mono'; font-size:10.5px; letter-spacing:.1em; text-transform:uppercase; color:var(--gold-deep); margin-bottom:8px;}
        .cq-spec-grid{display:grid; grid-template-columns:repeat(3,1fr); border:1px solid var(--line); margin:26px 0 28px; max-width:460px;}
        .cq-spec-cell{padding:16px 14px; border-right:1px solid var(--line);}
        .cq-spec-cell:last-child{border-right:none;}
        .cq-spec-val{font-family:'IBM Plex Mono'; font-size:16px;}
        .cq-spec-key{font-size:9.5px; letter-spacing:.08em; color:var(--muted); text-transform:uppercase; margin-top:4px;}
        .cq-p-actions{display:flex; gap:12px; align-items:center;}
        .cq-p-heart{border:1px solid var(--line); background:none; width:48px; height:48px; display:flex; align-items:center; justify-content:center; cursor:pointer; color:var(--ink);}
        .cq-p-heart.active{color:var(--gold-deep); border-color:var(--gold-deep);}
        .cq-btn-dark{background:var(--ink); color:#efe8d8; border:none; padding:15px 30px; font-size:12px; letter-spacing:.1em; text-transform:uppercase; font-weight:600; cursor:pointer;}
        .cq-btn-dark:hover{background:var(--gold-deep); color:var(--ink);}
        .cq-similar{padding:60px 5vw 100px; border-top:1px solid var(--line);}
        .cq-similar-title{font-family:'Fraunces',serif; font-size:24px; margin-bottom:24px;}

        /* CART / GARAGE */
        .cq-cart{padding:60px 5vw 100px; max-width:820px; margin:0 auto;}
        .cq-cart-title{font-family:'Fraunces',serif; font-size:36px; margin-bottom:36px;}
        .cq-cart-row{display:flex; align-items:center; gap:22px; padding:22px 0; border-bottom:1px solid var(--line); flex-wrap:wrap;}
        .cq-cart-img{width:110px; height:76px; object-fit:cover; background:#ddd4bc;}
        .cq-cart-info{flex:1; min-width:160px;}
        .cq-cart-brand{font-family:'IBM Plex Mono'; font-size:9.5px; letter-spacing:.1em; color:var(--muted); text-transform:uppercase;}
        .cq-cart-name{font-family:'Fraunces',serif; font-size:19px; margin-top:2px;}
        .cq-cart-price{font-family:'IBM Plex Mono'; font-size:15px; color:var(--gold-deep);}
        .cq-cart-remove{background:none; border:none; color:var(--muted); cursor:pointer; padding:6px;}
        .cq-cart-remove:hover{color:#a33;}
        .cq-cart-summary{margin-top:30px; border-top:2px solid var(--ink); padding-top:22px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;}
        .cq-cart-total{font-family:'IBM Plex Mono'; font-size:22px;}
        .cq-empty{text-align:center; padding:60px 0; color:var(--muted);}

        /* ABOUT PAGE */
        .cq-about-hero{background:var(--ink); color:#efe8d8; padding:100px 5vw 80px; text-align:center;}
        .cq-about-hero h1{font-family:'Fraunces',serif; font-size:clamp(36px,5vw,60px); max-width:760px; margin:14px auto 0;}
        .cq-timeline{padding:80px 5vw; max-width:760px; margin:0 auto;}
        .cq-timeline-item{display:grid; grid-template-columns:90px 1fr; gap:24px; padding:26px 0; border-top:1px solid var(--line);}
        .cq-timeline-year{font-family:'IBM Plex Mono'; color:var(--gold-deep); font-size:14px;}
        .cq-timeline-title{font-family:'Fraunces',serif; font-size:19px; margin-bottom:6px;}
        .cq-timeline-desc{color:var(--muted); font-size:13.5px; line-height:1.7;}
        .cq-trust-grid{display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:32px; padding:20px 5vw 90px;}
        .cq-trust-card{border:1px solid var(--line); padding:26px; background:var(--cream-2);}
        .cq-trust-card svg{color:var(--gold-deep); margin-bottom:14px;}
        .cq-trust-card h3{font-family:'Fraunces',serif; font-size:18px; margin-bottom:8px;}
        .cq-trust-card p{color:var(--muted); font-size:13px; line-height:1.65;}

        /* AUTH PAGE */
        .cq-auth-wrap{min-height:70vh; display:flex; align-items:center; justify-content:center; padding:60px 5vw;}
        .cq-auth-card{width:100%; max-width:400px; border:1px solid var(--line); background:var(--cream-2); padding:44px 38px;}
        .cq-auth-title{font-family:'Fraunces',serif; font-size:28px; margin-bottom:6px;}
        .cq-auth-sub{color:var(--muted); font-size:13px; margin-bottom:30px;}
        .cq-field{margin-bottom:18px;}
        .cq-field label{display:block; font-family:'IBM Plex Mono'; font-size:10.5px; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); margin-bottom:7px;}
        .cq-field input{width:100%; border:1px solid var(--line); background:#fff; padding:11px 13px; font-size:14px; outline:none; box-sizing:border-box;}
        .cq-field input:focus{border-color:var(--gold-deep);}
        .cq-auth-error{background:#f6e2df; border:1px solid #c98f86; color:#7a2e24; font-size:12.5px; padding:10px 12px; margin-bottom:16px;}
        .cq-auth-submit{width:100%; background:var(--ink); color:#efe8d8; border:none; padding:14px; font-size:12px; letter-spacing:.1em; text-transform:uppercase; font-weight:600; cursor:pointer; margin-top:6px;}
        .cq-auth-submit:hover{background:var(--gold-deep); color:var(--ink);}
        .cq-auth-submit:disabled{opacity:.6; cursor:default;}
        .cq-auth-switch{text-align:center; margin-top:20px; font-size:12.5px; color:var(--muted);}
        .cq-auth-switch button{background:none; border:none; color:var(--gold-deep); cursor:pointer; font-weight:600; text-decoration:underline; font-size:12.5px;}

        /* ACCOUNT MENU */
        .cq-account-wrap{position:relative;}
        .cq-account-menu{position:absolute; top:calc(100% + 12px); right:0; background:var(--ink); border:1px solid #443f32; min-width:200px; padding:8px; z-index:100;}
        .cq-account-name{font-family:'Fraunces',serif; font-size:15px; color:#efe8d8; padding:10px 12px; border-bottom:1px solid #2a2620; margin-bottom:6px;}
        .cq-account-menu button{width:100%; text-align:left; background:none; border:none; color:#cfc7b6; padding:10px 12px; font-size:12.5px; cursor:pointer; display:flex; align-items:center; gap:8px;}
        .cq-account-menu button:hover{color:var(--gold);}

        /* STORY (legacy home block, kept for continuity) */
        .cq-story{background:var(--ink); color:#efe8d8; padding:90px 5vw; display:grid; grid-template-columns:1fr 1fr; gap:60px;}
        @media(max-width:860px){.cq-story{grid-template-columns:1fr;}}
        .cq-story p{color:#c9c1b0; font-size:14.5px; line-height:1.9; font-weight:300; margin-bottom:18px; max-width:460px;}
        .cq-story strong{color:#efe8d8; font-weight:500;}

        /* FOOTER */
        .cq-footer{background:var(--ink); color:#8a8272; padding:30px 5vw; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; border-top:1px solid #2a2620;}
        .cq-footer-legal{font-family:'IBM Plex Mono'; font-size:10px; letter-spacing:.06em; max-width:600px; line-height:1.6;}

        /* TOAST */
        .cq-toast{position:fixed; top:20px; right:20px; z-index:300; background:var(--ink); color:#efe8d8; border:1px solid var(--gold); padding:13px 20px; font-size:13px; display:flex; align-items:center; gap:10px; animation:cq-slide .25s ease;}
        @keyframes cq-slide{from{opacity:0; transform:translateY(-10px);} to{opacity:1; transform:translateY(0);}}

        /* CHAT */
        .cq-chat-toggle{position:fixed; bottom:24px; right:24px; z-index:200; width:58px; height:58px; border-radius:50%; background:var(--ink); border:1.5px solid var(--gold); color:var(--gold); display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 8px 24px rgba(0,0,0,.3);}
        .cq-chat-panel{position:fixed; bottom:96px; right:24px; z-index:200; width:min(370px,90vw); height:min(500px,70vh); background:var(--cream); border:1px solid var(--line-dark); display:flex; flex-direction:column; box-shadow:0 20px 60px rgba(0,0,0,.4); transform:translateY(14px); opacity:0; pointer-events:none; transition:all .25s;}
        .cq-chat-panel.open{transform:translateY(0); opacity:1; pointer-events:auto;}
        .cq-chat-head{background:var(--ink); color:#efe8d8; padding:15px 18px; display:flex; justify-content:space-between; align-items:center;}
        .cq-chat-head-title{font-family:'IBM Plex Mono'; font-size:12px; letter-spacing:.08em;}
        .cq-chat-head-sub{font-family:'IBM Plex Mono'; font-size:9px; color:#9b9384; margin-top:2px;}
        .cq-chat-body{flex:1; overflow-y:auto; padding:16px; display:flex; flex-direction:column; gap:12px;}
        .cq-msg{max-width:88%; font-size:13px; line-height:1.55; padding:10px 12px;}
        .cq-msg.bot{background:#efe8d8; border:1px solid var(--line); align-self:flex-start;}
        .cq-msg.user{background:var(--ink); color:#efe8d8; align-self:flex-end;}
        .cq-chat-input-row{display:flex; border-top:1px solid var(--line); padding:10px;}
        .cq-chat-input{flex:1; border:1px solid var(--line); padding:9px 11px; font-family:'Inter'; font-size:13px; outline:none; background:#fff;}
        .cq-chat-input:focus{border-color:var(--gold-deep);}
        .cq-chat-send{margin-left:8px; background:var(--gold-deep); border:none; color:#fff; width:38px; cursor:pointer; display:flex; align-items:center; justify-content:center;}
        .cq-suggestions{display:flex; flex-wrap:wrap; gap:7px; padding:0 16px 12px;}
        .cq-sugg{font-family:'IBM Plex Mono'; font-size:10.5px; border:1px solid var(--line); background:none; padding:6px 10px; border-radius:12px; cursor:pointer; color:var(--gold-deep);}
      `}</style>

      {/* NAV */}
      <nav className="cq-nav">
        <Tooltip label="CONCOURS — an independent, curated marketplace for exotic and performance cars. A student capstone project, not affiliated with any manufacturer.">
          <div className="cq-logo" onClick={() => goTo("home")}>
            <div className="cq-logo-mark">C</div>
            <div>
              <div className="cq-logo-text">CONCOURS</div>
              <div className="cq-logo-sub">CURATED PERFORMANCE, EST. 2026</div>
            </div>
          </div>
        </Tooltip>

        <div className="cq-navlinks">
          <button onClick={() => goTo("home")} className={page === "home" ? "active" : ""}>Home</button>
          <button onClick={() => goTo("shop")} className={page === "shop" ? "active" : ""}>Collection</button>
          <button onClick={() => goTo("categories")} className={page === "categories" ? "active" : ""}>Categories</button>
          <button onClick={() => goTo("about")} className={page === "about" ? "active" : ""}>About</button>
          <button onClick={() => setChatOpen(true)}>Ask Concours AI</button>
        </div>

        <div className="cq-navicons">
          <button className="cq-iconbtn" onClick={() => setSearchOpen(o => !o)}>
            {searchOpen ? <X size={18} /> : <Search size={18} />}
          </button>
          <button className="cq-iconbtn" onClick={() => goTo("garage")}>
            <Heart size={18} />
            {wishlist.size > 0 && <span className="cq-badge">{wishlist.size}</span>}
          </button>
          <button className="cq-iconbtn" onClick={() => goTo("cart")}>
            <ShoppingBag size={18} />
            {cart.length > 0 && <span className="cq-badge">{cart.length}</span>}
          </button>
          {user ? (
            <div className="cq-account-wrap">
              <button className="cq-signin" onClick={() => setAccountMenu(o => !o)}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><User size={13} /> {user.name}</span>
              </button>
              {accountMenu && (
                <div className="cq-account-menu">
                  <div className="cq-account-name">{user.name}</div>
                  <button onClick={() => goTo("garage")}><Heart size={13} /> My Garage</button>
                  <button onClick={() => goTo("cart")}><ShoppingBag size={13} /> Reservations</button>
                  <button onClick={signOut}><LogOut size={13} /> Sign Out</button>
                </div>
              )}
            </div>
          ) : (
            <button className="cq-signin" onClick={() => { setAuthMode("signin"); goTo("signin"); }}>Sign In</button>
          )}
          <button className="cq-menubtn" onClick={() => setMobileNav(true)}><Menu size={22} /></button>
        </div>

        {searchOpen && (
          <div className="cq-search-overlay">
            <div className="cq-search-input-row">
              <Search size={18} color="#9b9384" />
              <input
                ref={searchInputRef}
                className="cq-search-input"
                placeholder="Search by make or model — try “Porsche” or “hypercar”"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && searchQuery.trim()) goToShopWithSearch(searchQuery); if (e.key === "Escape") setSearchOpen(false); }}
              />
            </div>
            {searchQuery.trim() === "" ? (
              <div className="cq-search-empty">Start typing a brand, model, or category.</div>
            ) : searchSuggestions.length === 0 ? (
              <div className="cq-search-empty">No lots match “{searchQuery}”.</div>
            ) : (
              <div className="cq-search-results">
                {searchSuggestions.map(c => (
                  <div className="cq-search-hit" key={c.id} onClick={() => goTo("product", c.id)}>
                    <CarImg car={c} />
                    <div>
                      <div className="cq-search-hit-brand">{c.brand}</div>
                      <div className="cq-search-hit-name">{c.model}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {searchQuery.trim() !== "" && (
              <button className="cq-search-all" onClick={() => goToShopWithSearch(searchQuery)}>See all results →</button>
            )}
          </div>
        )}
      </nav>

      {mobileNav && (
        <div className="cq-mobilenav">
          <button onClick={() => setMobileNav(false)} style={{ alignSelf: "flex-end", padding: 10 }}><X size={26} /></button>
          <button onClick={() => goTo("home")}>Home</button>
          <button onClick={() => goTo("shop")}>Collection</button>
          <button onClick={() => goTo("categories")}>Categories</button>
          <button onClick={() => goTo("about")}>About</button>
          <button onClick={() => goTo("garage")}>My Garage</button>
          <button onClick={() => goTo("cart")}>Reservations</button>
          <button onClick={() => { setMobileNav(false); setChatOpen(true); }}>Ask Concours AI</button>
          {!user && <button onClick={() => { setAuthMode("signin"); goTo("signin"); }}>Sign In</button>}
        </div>
      )}

      {toast && <div className="cq-toast">{toast}</div>}

      {/* HOME */}
      {page === "home" && (
        <>
          <section className="cq-hero">
            <CarImg car={CARS[0]} className="cq-hero-img" />
            <div className="cq-hero-grad" />
            <div className="cq-hero-tag">LOT {CARS[0].lot} — FEATURED</div>
            <div className="cq-hero-content">
              <div className="cq-eyebrow">50 Cars, Curated Not Cataloged</div>
              <h1 className="cq-hero-title">
                The {CARS[0].brand}<br /><em>{CARS[0].model}</em>
              </h1>
              <p className="cq-hero-sub">{CARS[0].about}</p>
              <div>
                <button className="cq-btn-gold" onClick={() => goTo("product", CARS[0].id)}>View This Lot →</button>
                <button className="cq-btn-outline" onClick={() => goTo("shop")}>Browse Collection</button>
              </div>
            </div>
          </section>

          <div className="cq-stats">
            <div className="cq-stat"><div className="cq-stat-num">{CARS.length}</div><div className="cq-stat-label">Cars Listed</div></div>
            <div className="cq-stat"><div className="cq-stat-num">{CATEGORY_LIST.length}</div><div className="cq-stat-label">Categories</div></div>
            <div className="cq-stat"><div className="cq-stat-num">{marqueBrands.length}+</div><div className="cq-stat-label">Marques</div></div>
            <div className="cq-stat"><div className="cq-stat-num">1965–2026</div><div className="cq-stat-label">Model Years</div></div>
          </div>

          <section className="cq-section">
            <div className="cq-section-head">
              <div>
                <div className="cq-section-eyebrow">// Featured Lots</div>
                <div className="cq-section-title">This Week's Selection</div>
              </div>
              <div className="cq-section-note">Every car in this collection is independently curated and verified against manufacturer specifications before listing.</div>
            </div>
            <div className="cq-grid">
              {CARS.slice(0, 8).map(car => (
                <ProductCard key={car.id} car={car} wishlist={wishlist} toggleWishlist={toggleWishlist} addToCart={addToCart} onOpen={() => goTo("product", car.id)} />
              ))}
            </div>
            <div style={{ textAlign: "center", marginTop: 44 }}>
              <button className="cq-btn-outline" style={{ marginLeft: 0, borderColor: "var(--line)", color: "var(--ink)" }} onClick={() => goTo("shop")}>View All {CARS.length} Lots →</button>
            </div>
          </section>

          <EditorialSplit
            eyebrow="// Our Standard"
            title="Curation Over Catalog"
            quote="We don't list everything. We list what earns its place — an engineering milestone, a halo of its era, or simply the fastest thing in its class."
            attribution="The CONCOURS Curation Desk"
            image={CARS.find(c => c.id === "pagani-utopia").image}
            cta="Read Our Story"
            onCta={() => goTo("about")}
          />

          <EditorialSplit
            eyebrow="// The Range"
            title="From Track Specials to Everyday Icons"
            quote="A collection isn't a showroom. It's a point of view about what deserves your attention this year."
            attribution="Head of Acquisitions"
            image={CARS.find(c => c.id === "porsche-taycan-turbo-gt").image}
            reverse
            cta="Explore Categories"
            onCta={() => goTo("categories")}
          />

          <section className="cq-section" style={{ paddingBottom: 20 }}>
            <div className="cq-section-head">
              <div>
                <div className="cq-section-eyebrow">// The Marques</div>
                <div className="cq-section-title">Every Badge, One Standard</div>
              </div>
              <div className="cq-section-note">Hover a mark for a short history of the marque behind it.</div>
            </div>
          </section>
          <div className="cq-marques">
            {marqueBrands.map(b => (
              <Tooltip key={b} label={BRAND_INFO[b] || b}>
                <div className="cq-marque">{b[0]}</div>
              </Tooltip>
            ))}
          </div>
        </>
      )}

      {/* CATEGORIES */}
      {page === "categories" && (
        <div>
          <section className="cq-about-hero" style={{ padding: "70px 5vw 50px" }}>
            <div className="cq-eyebrow" style={{ justifyContent: "center" }}>// Browse By Type</div>
            <h1>Ten Categories, Fifty Lots</h1>
          </section>
          <div className="cq-cat-grid">
            {CATEGORY_LIST.map(cat => {
              const sample = CARS.find(c => c.category === cat);
              const count = CARS.filter(c => c.category === cat).length;
              return (
                <div className="cq-cat-tile" key={cat} onClick={() => goToCategory(cat)}>
                  <CarImg car={sample} />
                  <div className="cq-cat-tile-copy">
                    <div className="cq-cat-tile-count">{count} Lots</div>
                    <div className="cq-cat-tile-name">{cat}</div>
                    <div className="cq-cat-tile-desc">{CATEGORY_META[cat]}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SHOP */}
      {page === "shop" && (
        <div className="cq-shop-wrap">
          <aside>
            <div className="cq-filter-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              Refine
              <button className="cq-clear" onClick={() => { setMaxPrice(4000000); setBrandFilter(new Set()); setCategoryFilter(new Set()); setShopQuery(""); }}>Clear</button>
            </div>
            <div className="cq-filter-group">
              <div className="cq-filter-label">Max Price: {money(maxPrice)}</div>
              <input className="cq-range" type="range" min="30000" max="4000000" step="10000" value={maxPrice} onChange={e => setMaxPrice(Number(e.target.value))} />
            </div>
            <div className="cq-filter-group">
              <div className="cq-filter-label">Category</div>
              {CATEGORY_LIST.map(cat => (
                <label key={cat} className="cq-check">
                  <input type="checkbox" checked={categoryFilter.has(cat)} onChange={() => {
                    setCategoryFilter(prev => { const next = new Set(prev); next.has(cat) ? next.delete(cat) : next.add(cat); return next; });
                  }} />
                  {cat}
                </label>
              ))}
            </div>
            <div className="cq-filter-group">
              <div className="cq-filter-label">Marque</div>
              {[...new Set(CARS.map(c => c.brand))].map(b => (
                <label key={b} className="cq-check">
                  <input type="checkbox" checked={brandFilter.has(b)} onChange={() => {
                    setBrandFilter(prev => { const next = new Set(prev); next.has(b) ? next.delete(b) : next.add(b); return next; });
                  }} />
                  {b}
                </label>
              ))}
            </div>
          </aside>
          <div>
            <div className="cq-shop-header">
              <div>
                <div className="cq-shop-count">{filteredCars.length} LOTS AVAILABLE</div>
                <div className="cq-shop-title">The Full Collection</div>
              </div>
              <input className="cq-shop-search" placeholder="Search this collection..." value={shopQuery} onChange={e => setShopQuery(e.target.value)} />
            </div>
            <div className="cq-grid">
              {filteredCars.map(car => (
                <ProductCard key={car.id} car={car} wishlist={wishlist} toggleWishlist={toggleWishlist} addToCart={addToCart} onOpen={() => goTo("product", car.id)} />
              ))}
              {filteredCars.length === 0 && <div className="cq-empty">No lots match these filters.</div>}
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT */}
      {page === "product" && selectedCar && (
        <>
          <div className="cq-product">
            <div>
              <button className="cq-back" onClick={() => goTo("shop")}><ChevronLeft size={14} /> BACK TO COLLECTION</button>
              <CarImg car={selectedCar} className="cq-product-img" />
              <div className="cq-lot-card">
                <span>LOT {selectedCar.lot}</span>
                <span>{selectedCar.year} · {selectedCar.origin}</span>
                <span>VERIFIED SPECS</span>
              </div>
            </div>
            <div>
              <div className="cq-p-eyebrow">
                <Tooltip label={BRAND_INFO[selectedCar.brand] || selectedCar.brand}><span>{selectedCar.brand}</span></Tooltip>
              </div>
              <h1 className="cq-p-title">{selectedCar.model}</h1>
              <div className="cq-p-cat">{selectedCar.category} · Lot {selectedCar.lot}</div>
              <div className="cq-p-price">{money(selectedCar.price)}</div>
              <div className="cq-p-about-label">About This Lot</div>
              <p className="cq-p-desc">{selectedCar.about}</p>
              <div className="cq-spec-grid">
                <div className="cq-spec-cell"><div className="cq-spec-val">{selectedCar.power}</div><div className="cq-spec-key">Power</div></div>
                <div className="cq-spec-cell"><div className="cq-spec-val">{selectedCar.accel}</div><div className="cq-spec-key">Acceleration</div></div>
                <div className="cq-spec-cell"><div className="cq-spec-val">{selectedCar.topSpeed}</div><div className="cq-spec-key">Top Speed</div></div>
              </div>
              <div className="cq-p-actions">
                <button className={"cq-p-heart" + (wishlist.has(selectedCar.id) ? " active" : "")} onClick={() => toggleWishlist(selectedCar.id)}>
                  <Heart size={18} fill={wishlist.has(selectedCar.id) ? "currentColor" : "none"} />
                </button>
                <button className="cq-btn-dark" onClick={() => addToCart(selectedCar)}>Reserve This Lot</button>
              </div>
            </div>
          </div>
          {similarCars.length > 0 && (
            <div className="cq-similar">
              <div className="cq-similar-title">More {selectedCar.category} Lots</div>
              <div className="cq-grid">
                {similarCars.map(car => (
                  <ProductCard key={car.id} car={car} wishlist={wishlist} toggleWishlist={toggleWishlist} addToCart={addToCart} onOpen={() => goTo("product", car.id)} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* CART */}
      {page === "cart" && (
        <div className="cq-cart">
          <h1 className="cq-cart-title">Your Reservations</h1>
          {cart.length === 0 ? (
            <div className="cq-empty">
              Your bag is empty.
              <div style={{ marginTop: 18 }}><button className="cq-btn-dark" onClick={() => goTo("shop")}>Browse The Collection</button></div>
            </div>
          ) : (
            <>
              {cart.map(car => (
                <div className="cq-cart-row" key={car.id}>
                  <CarImg car={car} className="cq-cart-img" />
                  <div className="cq-cart-info">
                    <div className="cq-cart-brand">{car.brand} · Lot {car.lot}</div>
                    <div className="cq-cart-name">{car.model}</div>
                  </div>
                  <div className="cq-cart-price">{money(car.price)}</div>
                  <button className="cq-cart-remove" onClick={() => removeFromCart(car.id)}><X size={18} /></button>
                </div>
              ))}
              <div className="cq-cart-summary">
                <div className="cq-cart-total">Total: {money(cartTotal)}</div>
                <button className="cq-btn-dark" onClick={() => showToast(user ? `Reservation request sent, ${user.name} — this is a capstone demo.` : "This is a capstone demo — sign in to place a reservation.")}>
                  {user ? "Proceed to Reservation" : "Sign In to Reserve"}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* GARAGE / WISHLIST */}
      {page === "garage" && (
        <div className="cq-cart">
          <h1 className="cq-cart-title">My Garage</h1>
          {wishlistCars.length === 0 ? (
            <div className="cq-empty">
              Nothing saved yet — tap the heart on any lot to add it here.
              <div style={{ marginTop: 18 }}><button className="cq-btn-dark" onClick={() => goTo("shop")}>Browse The Collection</button></div>
            </div>
          ) : (
            wishlistCars.map(car => (
              <div className="cq-cart-row" key={car.id}>
                <CarImg car={car} className="cq-cart-img" />
                <div className="cq-cart-info">
                  <div className="cq-cart-brand">{car.brand} · Lot {car.lot}</div>
                  <div className="cq-cart-name">{car.model}</div>
                </div>
                <div className="cq-cart-price">{money(car.price)}</div>
                <button className="cq-card-add" onClick={() => addToCart(car)}>Reserve</button>
                <button className="cq-cart-remove" onClick={() => toggleWishlist(car.id)}><X size={18} /></button>
              </div>
            ))
          )}
        </div>
      )}

      {/* ABOUT */}
      {page === "about" && (
        <div>
          <section className="cq-about-hero">
            <div className="cq-eyebrow" style={{ justifyContent: "center" }}>// About Concours</div>
            <h1>An Independent Point of View on Performance</h1>
          </section>

          <EditorialSplit
            eyebrow="// Why We Exist"
            title="Built as a Capstone, Run Like a Marketplace"
            quote="Most listings sites show you everything. We wanted to build one that only shows you what's worth your time."
            attribution="Founding Note, 2026"
            image={CARS.find(c => c.id === "ferrari-f40").image}
          />

          <div className="cq-timeline">
            <div className="cq-section-eyebrow">// How We Work</div>
            <div className="cq-section-title" style={{ marginBottom: 10 }}>Three Principles</div>
            <div className="cq-timeline-item">
              <div className="cq-timeline-year">01</div>
              <div>
                <div className="cq-timeline-title">Curated, not comprehensive</div>
                <div className="cq-timeline-desc">Every lot earns its place — an engineering milestone, a class-leading number, or a car that simply defines its era.</div>
              </div>
            </div>
            <div className="cq-timeline-item">
              <div className="cq-timeline-year">02</div>
              <div>
                <div className="cq-timeline-title">Specs, sourced and labeled</div>
                <div className="cq-timeline-desc">Figures shown are approximate and illustrative for this demo — always confirm exact pricing and specification with the seller.</div>
              </div>
            </div>
            <div className="cq-timeline-item">
              <div className="cq-timeline-year">03</div>
              <div>
                <div className="cq-timeline-title">Independent by design</div>
                <div className="cq-timeline-desc">CONCOURS is not affiliated with, endorsed by, or a dealer for any manufacturer represented in this collection.</div>
              </div>
            </div>
          </div>

          <div className="cq-trust-grid">
            <div className="cq-trust-card"><ShieldCheck size={26} /><h3>Independent Marketplace</h3><p>A student capstone project — not an official manufacturer storefront, and never presented as one.</p></div>
            <div className="cq-trust-card"><Sparkles size={26} /><h3>{CARS.length} Curated Lots</h3><p>Across {CATEGORY_LIST.length} categories, from six-figure hypercars to accessible sports coupés.</p></div>
            <div className="cq-trust-card"><Check size={26} /><h3>Verified Against Source</h3><p>Every spec sheet is checked against publicly available manufacturer figures before it's listed.</p></div>
          </div>
        </div>
      )}

      {/* SIGN IN */}
      {page === "signin" && (
        <div className="cq-auth-wrap">
          <div className="cq-auth-card">
            <div className="cq-auth-title">{authMode === "signin" ? "Sign In" : "Create Account"}</div>
            <div className="cq-auth-sub">{authMode === "signin" ? "Access your saved lots and reservations." : "Join CONCOURS to save lots and request reservations."}</div>
            {authError && <div className="cq-auth-error">{authError}</div>}
            <form onSubmit={submitAuth}>
              {authMode === "signup" && (
                <div className="cq-field">
                  <label>Full Name</label>
                  <input type="text" value={authForm.name} onChange={e => setAuthForm(f => ({ ...f, name: e.target.value }))} placeholder="Jordan Lee" />
                </div>
              )}
              <div className="cq-field">
                <label>Email</label>
                <input type="email" value={authForm.email} onChange={e => setAuthForm(f => ({ ...f, email: e.target.value }))} placeholder="you@example.com" />
              </div>
              <div className="cq-field">
                <label>Password</label>
                <input type="password" value={authForm.password} onChange={e => setAuthForm(f => ({ ...f, password: e.target.value }))} placeholder="••••••••" />
              </div>
              <button type="submit" className="cq-auth-submit" disabled={authSubmitting}>
                {authSubmitting ? "Please wait..." : authMode === "signin" ? "Sign In" : "Create Account"}
              </button>
            </form>
            <div className="cq-auth-switch">
              {authMode === "signin" ? (
                <>New to CONCOURS? <button onClick={() => { setAuthMode("signup"); setAuthError(""); }}>Create an account</button></>
              ) : (
                <>Already have an account? <button onClick={() => { setAuthMode("signin"); setAuthError(""); }}>Sign in</button></>
              )}
            </div>
          </div>
        </div>
      )}

      <footer className="cq-footer">
        <div className="cq-logo">
          <div className="cq-logo-mark">C</div>
          <div className="cq-logo-text" style={{ fontSize: 14 }}>CONCOURS</div>
        </div>
        <div className="cq-footer-legal">
          CONCOURS is an independent demo marketplace built for an internship capstone project, listing {CARS.length} cars across {CATEGORY_LIST.length} categories. Specs approximate.
        </div>
      </footer>

      {/* CHAT */}
      <button className="cq-chat-toggle" onClick={() => setChatOpen(o => !o)}>
        <MessageCircle size={22} />
      </button>
      <div className={"cq-chat-panel" + (chatOpen ? " open" : "")}>
        <div className="cq-chat-head">
          <div>
            <div className="cq-chat-head-title">CONCOURS AI</div>
            <div className="cq-chat-head-sub">ASK ABOUT ANY LOT</div>
          </div>
          <button className="cq-iconbtn" onClick={() => setChatOpen(false)}><X size={18} /></button>
        </div>
        <div className="cq-chat-body">
          {chatHistory.length === 0 && (
            <div className="cq-msg bot">Welcome to CONCOURS. Ask me about any of the {CARS.length} cars in the collection — specs, comparisons, or which lot fits what you're after.</div>
          )}
          {chatHistory.map((m, i) => (
            <div key={i} className={"cq-msg " + (m.role === "user" ? "user" : "bot")}>{m.content}</div>
          ))}
          {chatLoading && <div className="cq-msg bot">Pulling up the spec sheet...</div>}
          <div ref={chatEndRef} />
        </div>
        <div className="cq-suggestions">
          <button className="cq-sugg" onClick={() => sendChat("Ferrari vs Lamborghini — which is faster?")}>SF90 vs Revuelto?</button>
          <button className="cq-sugg" onClick={() => sendChat("What's the best electric performance car here under $250,000?")}>Best EV under $250k?</button>
        </div>
        <div className="cq-chat-input-row">
          <input className="cq-chat-input" placeholder="Ask about the collection..." value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendChat(chatInput)} />
          <button className="cq-chat-send" onClick={() => sendChat(chatInput)}><Send size={15} /></button>
        </div>
      </div>
    </div>
    </ImageCacheContext.Provider>
  );
}