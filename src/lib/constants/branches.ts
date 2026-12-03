

export type Room = { id: string; name: string; description: string; size: string; beds: string; amenities: string[]; pricePerNight: number };
export type Restaurant = { id: string; name: string; cuisine: string; description: string; hours: string };
export type MeetingSpace = { id: string; name: string; capacity: string; description: string };
export type Offer = { id: string; title: string; description: string; badge: string };
export type Treatment = { name: string; duration: string; description: string };
export type Experience = { title: string; description: string };
export type GalleryImage = { alt: string; category: "Hotel" | "Rooms" | "Dining" | "Meetings" | "Facilities" };

export type Branch = {
  slug: "karachi" | "islamabad" | "lahore";
  name: string; // e.g. "Karachi Grand Azure"
  city: string;
  tagline: string;
  intro: string;
  heroSlides: { heading: string }[];
  contact: { address: string; phone: string; fax?: string; email: string; lat: number; lng: number };
  rooms: Room[];
  dining: { title: string; subtitle: string; intro: string; venues: Restaurant[] };
  meetings: { intro: string; atAGlance: string[]; spaces: MeetingSpace[] };
  offers: Offer[];
  wellness: { spaName: string; eyebrow: string; description: string; hours: string; treatments: Treatment[]; amenities: string[] };
  weddings: { venueName: string; eyebrow: string; description: string; capacity: string; highlights: string[] };
  experiences: { subtitle: string; description: string; items: Experience[] };
  gallery: GalleryImage[];
  sustainability: { eyebrow: string; heading: string; description: string; caption: string };
};

export const branches: Branch[] = [
  // ───────────────────────── KARACHI ─────────────────────────
  {
    slug: "karachi",
    name: "Karachi Grand Azure",
    city: "Karachi",
    tagline: "Where the Arabian Sea meets timeless hospitality",
    intro:
      "Grand Azure Karachi is a 5-star seafront address in the heart of Clifton, a short drive from the sea breeze, the city's finest shopping and its business districts. Elegant suites, award-worthy dining and generous Karachi warmth make it the city's most graceful place to stay.",
    heroSlides: [
      { heading: "Seaside Elegance in the Heart of Karachi" },
      { heading: "An Elevated Dining Experience Rooted in Coastal Flavours" },
      { heading: "Celebrate Your Grandest Moments by the Sea" },
    ],
    contact: {
      address: "Seaview Boulevard, Clifton, Karachi 75600, Pakistan",
      phone: "+92 21 111 835 672",
      fax: "+92 21 3582 0000",
      email: "karachi@grandazureeverywhere.com",
      lat: 24.8138,
      lng: 67.03,
    },
    rooms: [
      { id: "khi-deluxe", name: "Deluxe Room", description: "A calm, light-filled room with a city view, warm wood finishes and a work desk for the business traveller.", size: "38 m²", beds: "1 King or 2 Twin", amenities: ["Free Wi-Fi", "Smart TV", "Nespresso machine", "Rain shower", "Work desk"], pricePerNight: 32000 },
      { id: "khi-premier-sea", name: "Premier Sea View Room", description: "Floor-to-ceiling windows frame the Arabian Sea. Wake up to sunrise over the water from your private balcony.", size: "44 m²", beds: "1 King", amenities: ["Sea view balcony", "Free Wi-Fi", "Bathtub", "Minibar", "Lounge chair"], pricePerNight: 42000 },
      { id: "khi-executive", name: "Executive Suite", description: "A separate living area, executive lounge access and complimentary evening canapés.", size: "68 m²", beds: "1 King", amenities: ["Lounge access", "Separate living room", "Butler on request", "Evening canapés", "Airport transfer"], pricePerNight: 62000 },
      { id: "khi-family", name: "Family Suite", description: "Two connecting rooms with a children's corner, ideal for families visiting Karachi.", size: "75 m²", beds: "1 King + 2 Twin", amenities: ["Connecting rooms", "Kids' amenities", "Free breakfast", "Two bathrooms", "Pool access"], pricePerNight: 70000 },
      { id: "khi-presidential", name: "Grand Azure Presidential Suite", description: "Our signature suite: panoramic sea views, a private dining room, a study and a marble bathroom with soaking tub.", size: "160 m²", beds: "1 King", amenities: ["Panoramic sea view", "Private dining room", "24-hour butler", "Chauffeur service", "Private spa treatment"], pricePerNight: 185000 },
    ],
    dining: {
      title: "Dining",
      subtitle: "EATING OUT IN KARACHI",
      intro:
        "Blending the finest of traditional Pakistani cuisine with coastal flavours and culinary inspirations from around the world, Grand Azure Karachi offers a distinctive selection of dining venues. Each one showcases a rich tapestry of flavours, thoughtfully curated by a talented and passionate culinary team.",
      venues: [
      { id: "khi-seasalt", name: "Sea Salt Grill", cuisine: "Seafood & Grill", description: "The day's catch from the Arabian Sea, grilled over charcoal and served with house-made sauces and fresh bread. Open kitchen, ocean-inspired interiors.", hours: "Dinner: 7:00 PM – 11:30 PM" },
      { id: "khi-dastarkhwan", name: "Dastarkhwan", cuisine: "Pakistani & Karachi Street Classics", description: "Nihari, haleem, biryani and seekh kebabs, prepared the way Karachi families have served them for generations, in a warm, courtyard-style room.", hours: "Lunch 12:30 – 3:30 PM | Dinner 7:00 – 11:30 PM" },
      { id: "khi-chai", name: "Chai Wala Lounge", cuisine: "Café, Tea & Light Bites", description: "Doodh patti, Kashmiri chai and pastries all day, plus a high tea that has become a Clifton tradition.", hours: "Daily 8:00 AM – 12:00 AM" },
      ],
    },
    meetings: {
      intro:
        "Grand Azure Karachi offers refined spaces for conferences, board meetings and private events of every scale, from executive boardroom sessions to grand receptions for up to 700 guests. Modern audiovisual technology, high-speed Wi-Fi and a dedicated events team come as standard.",
      atAGlance: ["8 meeting and banquet venues", "Largest hall: up to 700 guests", "Pillar-free ballroom", "Full AV and live-streaming support", "Dedicated events manager", "In-house catering"],
      spaces: [
        { id: "khi-grand-ballroom", name: "Grand Azure Grand Ballroom", capacity: "Up to 700 guests (reception)", description: "Pillar-free ballroom with crystal lighting and a built-in stage." },
        { id: "khi-clifton-hall", name: "Clifton Hall", capacity: "Up to 250 guests", description: "Flexible hall for seminars, product launches and dinners." },
        { id: "khi-boardroom", name: "The Boardroom", capacity: "Up to 20 guests", description: "Executive boardroom with video conferencing and private lounge." },
      ],
    },
    offers: [
      { id: "khi-offer-1", title: "Seaside Escape", description: "Stay 2 nights and enjoy breakfast daily, a sunset dinner at Sea Salt Grill and late check-out until 3 PM.", badge: "Weekend Special" },
      { id: "khi-offer-2", title: "Early Bird Saver", description: "Book 21 days ahead and save up to 20% on the best available rate.", badge: "Save 20%" },
      { id: "khi-offer-3", title: "Business Traveller Package", description: "Executive room with breakfast, laundry for two items, airport transfer and meeting room access for 2 hours.", badge: "Corporate" },
      { id: "khi-offer-4", title: "Romantic Getaway", description: "Premier Sea View Room, rose-petal turndown, candle-lit dinner and a couples' massage at Sukoon Spa.", badge: "Couples" },
    ],
    wellness: {
      spaName: "Sukoon Spa & Health Club",
      eyebrow: "THE PINNACLE OF WELLNESS",
      description:
        "Sukoon means peace, and that is exactly what you will find here. Rejuvenate mind, body and spirit with treatments that blend traditional techniques and modern expertise. Our therapists tailor every session to your needs, whether you seek relaxation, stress relief or renewed energy.",
      hours: "Daily 9:00 AM – 9:00 PM",
      treatments: [
        { name: "Sea Salt Body Scrub", duration: "60 min", description: "Exfoliating scrub with mineral-rich sea salt and essential oils." },
        { name: "Signature Grand Azure Massage", duration: "90 min", description: "Deep-tissue and aromatherapy massage for total release." },
        { name: "Hot Stone Therapy", duration: "75 min", description: "Heated basalt stones to melt away tension." },
        { name: "Radiance Facial", duration: "60 min", description: "Hydrating facial for glowing skin after a long journey." },
      ],
      amenities: ["Indoor heated pool", "Steam room and sauna", "Fully equipped gym", "Yoga studio", "Couples' treatment suite"],
    },
    weddings: {
      venueName: "Karachi Grand Azure Wedding Venue",
      eyebrow: "WEDDINGS, HONEYMOONS & SPECIAL OCCASIONS",
      description:
        "From an intimate nikah to a grand walima, we turn your most cherished moments into unforgettable celebrations. Our ballroom, sea-facing lawns and tailored service provide the perfect backdrop, from planning to the last dance.",
      capacity: "Indoor up to 700 | Lawn up to 500",
      highlights: ["Customised stage and floral design", "Bridal suite and groom's lounge", "Bespoke wedding menus", "Honeymoon suite upgrade", "Dedicated wedding planner"],
    },
    experiences: {
      subtitle: "FROM COASTAL VIEWS TO CULTURAL JOURNEYS",
      description:
        "Discover the best of Karachi with sunset walks along Clifton Beach, visits to the historic Frere Hall and Mohatta Palace, and the colourful bazaars of Zainab Market. Our concierge can arrange guided city tours, boat rides and street-food trails.",
      items: [
        { title: "Clifton Beach Sunset", description: "A short ride from the hotel; perfect for golden-hour walks." },
        { title: "Mohatta Palace & Frere Hall", description: "Colonial-era architecture and art in the heart of the city." },
        { title: "Karachi Street Food Trail", description: "A guided evening of biryani, bun kebab and kulfi." },
        { title: "Port Grand Evening", description: "Waterfront dining, shops and live music at the harbour." },
      ],
    },
    gallery: [
      { alt: "Hotel exterior at dusk", category: "Hotel" },
      { alt: "Grand lobby", category: "Hotel" },
      { alt: "Premier Sea View Room", category: "Rooms" },
      { alt: "Presidential Suite living area", category: "Rooms" },
      { alt: "Sea Salt Grill", category: "Dining" },
      { alt: "High tea at Chai Wala Lounge", category: "Dining" },
      { alt: "Grand Azure Grand Ballroom", category: "Meetings" },
      { alt: "Infinity pool", category: "Facilities" },
      { alt: "Sukoon Spa treatment room", category: "Facilities" },
    ],
    sustainability: {
      eyebrow: "SUSTAINABILITY – SOCIAL IMPACT",
      heading: "Sustainability & Purpose",
      description:
        "Our Karachi hotel supports coastal clean-up drives, sources seafood from responsible fisheries, and reduces single-use plastic across rooms and restaurants, caring for the city and the sea that define it.",
      caption: "Beach clean-up with our team and local volunteers",
    },
  },

  // ───────────────────────── ISLAMABAD ─────────────────────────
  {
    slug: "islamabad",
    name: "Islamabad Grand Azure",
    city: "Islamabad",
    tagline: "A serene retreat at the foot of the Margalla Hills",
    intro:
      "Set among landscaped gardens with views of the Margalla Hills, Grand Azure Islamabad blends calm, greenery and refined service in Pakistan's capital. Close to the diplomatic enclave, convention centres and Faisal Mosque, it is equally suited to business, family and leisure stays.",
    heroSlides: [
      { heading: "Calm Luxury Beneath the Margalla Hills" },
      { heading: "Garden Dining Rooted in Craft and Tradition" },
      { heading: "Where Capital Meetings Meet Quiet Elegance" },
    ],
    contact: {
      address: "Constitution Avenue, Sector G-5, Islamabad 44000, Pakistan",
      phone: "+92 51 111 835 672",
      fax: "+92 51 2874 000",
      email: "islamabad@grandazureeverywhere.com",
      lat: 33.7294,
      lng: 73.0931,
    },
    rooms: [
      { id: "isb-deluxe", name: "Deluxe Room", description: "Quiet, elegant room overlooking the gardens, with a comfortable seating nook and generous natural light.", size: "36 m²", beds: "1 King or 2 Twin", amenities: ["Free Wi-Fi", "Garden view", "Smart TV", "Tea & coffee station", "Rain shower"], pricePerNight: 28000 },
      { id: "isb-hills", name: "Margalla View Room", description: "Wake up to mist on the Margalla Hills from your private balcony.", size: "42 m²", beds: "1 King", amenities: ["Hill-view balcony", "Free Wi-Fi", "Bathtub", "Minibar", "Work desk"], pricePerNight: 36000 },
      { id: "isb-club", name: "Club Room", description: "Includes Grand Azure Club lounge access with breakfast, afternoon tea and evening drinks.", size: "46 m²", beds: "1 King", amenities: ["Club lounge", "Complimentary breakfast", "Evening canapés", "Late check-out", "Express laundry"], pricePerNight: 48000 },
      { id: "isb-diplomat", name: "Diplomat Suite", description: "A refined suite with a separate lounge and meeting corner for longer stays and private discussions.", size: "70 m²", beds: "1 King", amenities: ["Separate living room", "Meeting table", "Butler on request", "Airport transfer", "Premium toiletries"], pricePerNight: 68000 },
      { id: "isb-presidential", name: "Grand Azure Presidential Suite", description: "Our signature suite with garden terrace, formal dining room, study and a marble bathroom.", size: "170 m²", beds: "1 King", amenities: ["Private terrace", "Formal dining room", "24-hour butler", "Chauffeur service", "In-suite spa treatment"], pricePerNight: 175000 },
    ],
    dining: {
      title: "Dining",
      subtitle: "EATING OUT IN ISLAMABAD",
      intro:
        "Blending the finest of traditional Pakistani cuisine with culinary inspirations from the Middle East and around the world, Grand Azure Islamabad offers a distinctive selection of dining venues. Each one showcases a rich tapestry of flavours, thoughtfully curated by a talented and passionate culinary team.",
      venues: [
      { id: "isb-terrace", name: "Margalla Terrace", cuisine: "International & Grill", description: "Open-air dining with views of the hills, serving a seasonal international menu and live grill specials.", hours: "Breakfast 6:30 – 10:30 AM | Dinner 7:00 – 11:30 PM" },
      { id: "isb-saffron", name: "Saffron Table", cuisine: "Pakistani & Mughlai", description: "Slow-cooked karahi, handi and kebabs served in a room warmed by wood, brass and candlelight.", hours: "Lunch 12:30 – 3:30 PM | Dinner 7:00 – 11:30 PM" },
      { id: "isb-pine", name: "The Pine Café", cuisine: "Café & Bakery", description: "Fresh bread, pastries, speciality coffee and light lunches in a bright garden-facing café.", hours: "Daily 8:00 AM – 11:00 PM" },
      ],
    },
    meetings: {
      intro:
        "Grand Azure Islamabad offers an exceptional setting for conferences, business meetings and private events of all scales, from executive boardroom sessions to grand receptions for up to 800 guests. Refined interiors, advanced audiovisual technology, high-speed Wi-Fi and fully tailored services come together for seamless events.",
      atAGlance: ["10 meeting and banquet venues", "Largest hall: up to 800 guests", "Garden lawns for outdoor events", "Simultaneous translation booths", "Dedicated events manager", "In-house catering"],
      spaces: [
        { id: "isb-grand-hall", name: "Grand Azure Grand Hall", capacity: "Up to 800 guests (reception)", description: "Our largest hall with a divisible layout and state-of-the-art AV." },
        { id: "isb-margalla-room", name: "Margalla Room", capacity: "Up to 300 guests", description: "Natural light and garden access for conferences and gala dinners." },
        { id: "isb-board", name: "The Executive Boardroom", capacity: "Up to 24 guests", description: "Private boardroom with video conferencing and pre-function lounge." },
      ],
    },
    offers: [
      { id: "isb-offer-1", title: "Hills & Gardens Retreat", description: "Two nights with breakfast, a guided Margalla morning walk and afternoon tea in the garden.", badge: "Weekend Special" },
      { id: "isb-offer-2", title: "Long Stay Saver", description: "Stay 5 nights or more and save up to 25% with free laundry for the first three days.", badge: "Save 25%" },
      { id: "isb-offer-3", title: "Conference Package", description: "Full-day meeting room, two coffee breaks, lunch and AV for groups of 20 or more, per person.", badge: "Corporate" },
      { id: "isb-offer-4", title: "Family Staycation", description: "Family Suite, free breakfast for children under 12, kids' pool time and a garden picnic basket.", badge: "Families" },
    ],
    wellness: {
      spaName: "Margalla Spa & Health Club",
      eyebrow: "THE PINNACLE OF WELLNESS",
      description:
        "Step into Margalla Spa, a sanctuary of serenity and wellbeing. Rejuvenate your mind, body and spirit with a curated selection of revitalising treatments that blend ancient techniques with modern expertise, tailored to your needs.",
      hours: "Daily 9:00 AM – 9:00 PM",
      treatments: [
        { name: "Himalayan Salt Massage", duration: "75 min", description: "Warm Himalayan salt stones and oils to ease tension." },
        { name: "Hilltop Aromatherapy", duration: "60 min", description: "Calming pine and lavender blend with slow, flowing strokes." },
        { name: "Rose Petal Body Wrap", duration: "60 min", description: "Hydrating wrap for soft, glowing skin." },
        { name: "Deep Tissue Recovery", duration: "90 min", description: "Targeted work for travel-tired shoulders and back." },
      ],
      amenities: ["Heated indoor pool", "Himalayan salt room", "Steam and sauna", "Gym and personal trainers", "Outdoor yoga lawn"],
    },
    weddings: {
      venueName: "Islamabad Grand Azure Wedding Venue",
      eyebrow: "WEDDINGS, HONEYMOONS & SPECIAL OCCASIONS",
      description:
        "At Grand Azure Islamabad we turn your most cherished moments into unforgettable celebrations. Whether you are planning a dream wedding, a romantic honeymoon or an elegant special occasion, our stunning venues, lush gardens and exceptional service provide the perfect backdrop, from intimate gatherings to grand receptions.",
      capacity: "Indoor up to 800 | Garden up to 600",
      highlights: ["Garden mehndi and baraat arrival", "Chandelier ballroom", "Custom floral and stage design", "Bridal suite", "Dedicated wedding planner"],
    },
    experiences: {
      subtitle: "FROM SCENIC VIEWS TO CULTURAL JOURNEYS",
      description:
        "Discover the best of Islamabad with serene walks along the Margalla Hills trails, breathtaking views from Daman-e-Koh, and landmarks like Faisal Mosque and the Pakistan Monument. Explore Saidpur Village and vibrant markets, with the concierge arranging every detail.",
      items: [
        { title: "Margalla Hills Trail Walk", description: "Guided sunrise hikes starting minutes from the hotel." },
        { title: "Daman-e-Koh Viewpoint", description: "Panoramic views of the city and the hills at golden hour." },
        { title: "Faisal Mosque & Pakistan Monument", description: "Guided visits to the capital's most iconic landmarks." },
        { title: "Saidpur Village Evening", description: "Heritage lanes, crafts and dinner on the hillside." },
      ],
    },
    gallery: [
      { alt: "Hotel and gardens", category: "Hotel" },
      { alt: "Landscaped gardens", category: "Hotel" },
      { alt: "Margalla View Room", category: "Rooms" },
      { alt: "Diplomat Suite", category: "Rooms" },
      { alt: "Saffron Table", category: "Dining" },
      { alt: "Margalla Terrace", category: "Dining" },
      { alt: "Grand Azure Grand Hall", category: "Meetings" },
      { alt: "Outdoor pool", category: "Facilities" },
      { alt: "Margalla Spa", category: "Facilities" },
    ],
    sustainability: {
      eyebrow: "SUSTAINABILITY – SOCIAL IMPACT",
      heading: "Sustainability & Purpose",
      description:
        "Our Islamabad hotel is guided by cultural, community and environmental stewardship: tree-planting on the Margalla slopes, local artisan partnerships, solar water heating and zero-waste kitchens, honouring nature and preserving heritage.",
      caption: "Tree-planting day with staff and local schools",
    },
  },

  // ───────────────────────── LAHORE ─────────────────────────
  {
    slug: "lahore",
    name: "Lahore Grand Azure",
    city: "Lahore",
    tagline: "A royal welcome in the cultural heart of Pakistan",
    intro:
      "Grand Azure Lahore draws on the grandeur of Mughal architecture with modern comfort. Carved arches, courtyard gardens and rich Punjabi hospitality set the tone, minutes from the Walled City, Badshahi Mosque and the city's famous food streets.",
    heroSlides: [
      { heading: "Mughal Grandeur Meets Modern Luxury" },
      { heading: "A Dining Experience Rooted in Lahori Tradition" },
      { heading: "Weddings Worthy of a Royal Court" },
    ],
    contact: {
      address: "Main Gulberg Boulevard, Gulberg III, Lahore 54660, Pakistan",
      phone: "+92 42 111 835 672",
      fax: "+92 42 3577 0000",
      email: "lahore@grandazureeverywhere.com",
      lat: 31.5497,
      lng: 74.3436,
    },
    rooms: [
      { id: "lhr-deluxe", name: "Deluxe Room", description: "Warm heritage-inspired interiors with hand-crafted woodwork and a comfortable work area.", size: "37 m²", beds: "1 King or 2 Twin", amenities: ["Free Wi-Fi", "Smart TV", "Tea & coffee station", "Rain shower", "Work desk"], pricePerNight: 27000 },
      { id: "lhr-courtyard", name: "Courtyard Room", description: "Overlooks the central courtyard garden and fountain, with a quiet seating alcove.", size: "41 m²", beds: "1 King", amenities: ["Courtyard view", "Free Wi-Fi", "Bathtub", "Minibar", "Seating alcove"], pricePerNight: 35000 },
      { id: "lhr-heritage", name: "Heritage Suite", description: "Handcrafted furnishings, a jharoka-style window seat and a separate lounge inspired by Lahore's havelis.", size: "65 m²", beds: "1 King", amenities: ["Separate lounge", "Jharoka window seat", "Evening canapés", "Butler on request", "Airport transfer"], pricePerNight: 58000 },
      { id: "lhr-family", name: "Family Suite", description: "Two connecting rooms for families and small groups, with generous space and kids' amenities.", size: "72 m²", beds: "1 King + 2 Twin", amenities: ["Connecting rooms", "Free breakfast", "Kids' amenities", "Two bathrooms", "Pool access"], pricePerNight: 66000 },
      { id: "lhr-royal", name: "Grand Azure Royal Suite", description: "Our grandest suite: private courtyard terrace, formal dining room, study and a marble hammam-style bathroom.", size: "165 m²", beds: "1 King", amenities: ["Private terrace", "Formal dining room", "24-hour butler", "Chauffeur service", "In-suite spa treatment"], pricePerNight: 170000 },
    ],
    dining: {
      title: "Dining",
      subtitle: "EATING OUT IN LAHORE",
      intro:
        "Rooted in the legendary food culture of Lahore and enriched by flavours from around the world, Grand Azure Lahore offers a distinctive selection of dining venues. Each one showcases a rich tapestry of flavours, thoughtfully curated by a talented and passionate culinary team.",
      venues: [
      { id: "lhr-haveli", name: "Haveli Kitchen", cuisine: "Authentic Lahori", description: "Paye, siri, murgh cholay and charcoal-fired tikka, served in a beautifully restored haveli-style dining room.", hours: "Lunch 12:30 – 3:30 PM | Dinner 7:00 – 11:30 PM" },
      { id: "lhr-anarkali", name: "Anarkali Brasserie", cuisine: "International", description: "All-day dining with a global menu, live pasta station and a spectacular weekend brunch.", hours: "Daily 6:30 AM – 11:30 PM" },
      { id: "lhr-chai", name: "Courtyard Chai House", cuisine: "Tea, Desserts & Lahori Sweets", description: "Kashmiri chai, jalebi, falooda and freshly made sweets by the fountain.", hours: "Daily 10:00 AM – 12:00 AM" },
      ],
    },
    meetings: {
      intro:
        "Grand Azure Lahore offers an elegant setting for conferences, business meetings and private events of all scales, from executive boardroom sessions to grand receptions for up to 900 guests. Combining Mughal-inspired interiors with modern audiovisual technology, high-speed Wi-Fi and fully tailored services.",
      atAGlance: ["9 meeting and banquet venues", "Largest hall: up to 900 guests", "Courtyard for outdoor receptions", "Full AV and live-streaming support", "Dedicated events manager", "In-house catering"],
      spaces: [
        { id: "lhr-durbar", name: "Grand Azure Durbar Hall", capacity: "Up to 900 guests (reception)", description: "A grand hall with hand-carved ceilings and chandeliers." },
        { id: "lhr-shalimar", name: "Shalimar Room", capacity: "Up to 300 guests", description: "Garden-facing room for conferences and dinners." },
        { id: "lhr-board", name: "The Diwan-e-Khas Boardroom", capacity: "Up to 20 guests", description: "Private boardroom with video conferencing." },
      ],
    },
    offers: [
      { id: "lhr-offer-1", title: "Walled City Weekend", description: "Two nights with breakfast, a guided Walled City tour and dinner at Haveli Kitchen.", badge: "Weekend Special" },
      { id: "lhr-offer-2", title: "Foodie's Lahore", description: "Stay with breakfast and a guided evening Food Street tasting with our chef.", badge: "Culinary" },
      { id: "lhr-offer-3", title: "Shaadi Season Package", description: "Room blocks for wedding guests with a bridal suite upgrade and a complimentary tasting menu.", badge: "Weddings" },
      { id: "lhr-offer-4", title: "Advance Purchase", description: "Book 30 days in advance and save up to 25% on the flexible rate.", badge: "Save 25%" },
    ],
    wellness: {
      spaName: "Gulab Spa & Wellness",
      eyebrow: "THE PINNACLE OF WELLNESS",
      description:
        "Step into Gulab Spa, a sanctuary inspired by Lahore's rose gardens. Revitalising treatments blend ancient traditions with modern expertise, with skilled therapists tailoring each experience to your needs, whether you seek relaxation, stress relief or renewed energy.",
      hours: "Daily 9:00 AM – 10:00 PM",
      treatments: [
        { name: "Rose Petal Ritual", duration: "90 min", description: "Our signature rose-oil massage with a petal-infused foot bath." },
        { name: "Hammam Experience", duration: "75 min", description: "Steam, black-soap scrub and rinse in a traditional hammam." },
        { name: "Sandalwood Facial", duration: "60 min", description: "Brightening facial with sandalwood and saffron." },
        { name: "Bridal Glow Package", duration: "3 hrs", description: "Pre-wedding body and facial treatments for brides." },
      ],
      amenities: ["Indoor pool", "Hammam", "Steam and sauna", "Gym", "Bridal preparation suite"],
    },
    weddings: {
      venueName: "Lahore Grand Azure Wedding Venue",
      eyebrow: "WEDDINGS, HONEYMOONS & SPECIAL OCCASIONS",
      description:
        "In the city of grand shaadis, Grand Azure Lahore sets the stage for your most cherished moments. Our Durbar Hall, courtyard gardens and exceptional service create a royal backdrop, from intimate mehndi evenings to magnificent barat and walima receptions.",
      capacity: "Indoor up to 900 | Courtyard up to 500",
      highlights: ["Mughal-style stage and décor", "Courtyard mehndi setups", "Bridal suite with dressing room", "Custom menus with live stations", "Dedicated wedding planner"],
    },
    experiences: {
      subtitle: "FROM ROYAL HERITAGE TO CULINARY JOURNEYS",
      description:
        "Explore Lahore's living history: the Badshahi Mosque, Lahore Fort, the lanes of the Walled City, Shalimar Gardens and the legendary Food Street. Our concierge arranges private guides, rickshaw tours and cultural evenings, so you experience Lahore's best.",
      items: [
        { title: "Badshahi Mosque & Lahore Fort", description: "Guided visit to two of the Mughal era's greatest monuments." },
        { title: "Walled City Heritage Walk", description: "Haveli doorways, bazaars and centuries-old lanes." },
        { title: "Food Street Evening", description: "Kebabs, lassi and sweets, guided by our chef." },
        { title: "Shalimar Gardens", description: "Stroll the terraced Mughal gardens and fountains." },
      ],
    },
    gallery: [
      { alt: "Hotel facade", category: "Hotel" },
      { alt: "Courtyard garden and fountain", category: "Hotel" },
      { alt: "Courtyard Room", category: "Rooms" },
      { alt: "Royal Suite", category: "Rooms" },
      { alt: "Haveli Kitchen", category: "Dining" },
      { alt: "Courtyard Chai House", category: "Dining" },
      { alt: "Grand Azure Durbar Hall", category: "Meetings" },
      { alt: "Indoor pool", category: "Facilities" },
      { alt: "Gulab Spa hammam", category: "Facilities" },
    ],
    sustainability: {
      eyebrow: "SUSTAINABILITY – SOCIAL IMPACT",
      heading: "Sustainability & Purpose",
      description:
        "Our Lahore hotel champions cultural preservation, supporting local craftspeople, heritage restoration projects and water-saving initiatives, honouring Lahore's history while caring for its future.",
      caption: "Partnership with local artisans in the Walled City",
    },
  },
];

export const getBranch = (slug: string) => branches.find((b) => b.slug === slug);