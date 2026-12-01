import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function ensureDestination(data: {
  name: string;
  country: string;
  description: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  category: string;
  estimatedDailyBudget: number;
}) {
  const existing = await prisma.destination.findFirst({
    where: {
      name: { equals: data.name, mode: 'insensitive' },
      country: { equals: data.country, mode: 'insensitive' },
    },
  });
  if (existing) return existing;
  return prisma.destination.create({ data });
}

async function ensureAttraction(data: {
  destinationId: string;
  name: string;
  description: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  category: string;
  estimatedCost: number;
}) {
  const existing = await prisma.attraction.findFirst({
    where: {
      destinationId: data.destinationId,
      name: { equals: data.name, mode: 'insensitive' },
    },
  });
  if (existing) return existing;
  return prisma.attraction.create({ data });
}

async function main() {
  console.log('🌱 Seeding TRIPLY database...');

  // Create destinations (idempotent)
  const baseDestinationsData = [
    {
      name: 'Santorini',
      country: 'Greece',
      description: 'A stunning volcanic island known for its iconic white-washed buildings, blue-domed churches, and breathtaking sunsets. Santorini offers a perfect blend of romance, history, and Mediterranean charm.',
      imageUrl: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=1200',
      latitude: 36.3932,
      longitude: 25.4615,
      category: 'Beaches',
      estimatedDailyBudget: 150,
    },
    {
      name: 'Kyoto',
      country: 'Japan',
      description: 'Japan\'s ancient imperial capital is a city of sublime temples, traditional tea houses, and extraordinary seasonal beauty. Cherry blossoms in spring and fiery maples in autumn make it unforgettable.',
      imageUrl: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200',
      latitude: 35.0116,
      longitude: 135.7681,
      category: 'Cultural',
      estimatedDailyBudget: 100,
    },
    {
      name: 'Bali',
      country: 'Indonesia',
      description: 'The Island of the Gods offers a magical combination of lush tropical landscapes, ancient temples, vibrant arts, and world-class surf beaches. It is a spiritual and sensory paradise.',
      imageUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200',
      latitude: -8.3405,
      longitude: 115.0920,
      category: 'Beaches',
      estimatedDailyBudget: 60,
    },
    {
      name: 'Banff',
      country: 'Canada',
      description: 'Nestled in the heart of the Canadian Rockies, Banff National Park is a world of towering peaks, turquoise glacial lakes, and abundant wildlife. A paradise for outdoor adventure seekers.',
      imageUrl: 'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=1200',
      latitude: 51.1784,
      longitude: -115.5708,
      category: 'Mountains',
      estimatedDailyBudget: 120,
    },
    {
      name: 'Amalfi Coast',
      country: 'Italy',
      description: 'The Amalfi Coast is a stunning stretch of coastline in southern Italy, with dramatic cliffs dropping into the sparkling Mediterranean Sea, dotted with colourful fishing villages and lemon groves.',
      imageUrl: 'https://images.unsplash.com/photo-1612698093158-e07ac200d44e?w=1200',
      latitude: 40.6333,
      longitude: 14.6029,
      category: 'Beaches',
      estimatedDailyBudget: 180,
    },
    {
      name: 'Machu Picchu',
      country: 'Peru',
      description: 'The legendary Inca citadel set high in the Andes Mountains is one of the world\'s greatest archaeological sites. Its mysterious ruins and spectacular mountain scenery are truly awe-inspiring.',
      imageUrl: 'https://images.unsplash.com/photo-1587595431973-160d0d94add1?w=1200',
      latitude: -13.1631,
      longitude: -72.5450,
      category: 'Adventure',
      estimatedDailyBudget: 80,
    },
    {
      name: 'Maldives',
      country: 'Maldives',
      description: 'A tropical paradise of pristine white-sand beaches, crystal-clear lagoons, and vibrant coral reefs. The Maldives offers unrivalled luxury and seclusion in the Indian Ocean.',
      imageUrl: 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=1200',
      latitude: 3.2028,
      longitude: 73.2207,
      category: 'Beaches',
      estimatedDailyBudget: 300,
    },
    {
      name: 'Hyderabad',
      country: 'India',
      description: 'The City of Pearls blends a rich Mughal heritage with a thriving technology hub. From the iconic Charminar to the flavoursome biryani and bustling old bazaars, Hyderabad is a sensory delight.',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Charminar_Hyderabad_1.jpg/1280px-Charminar_Hyderabad_1.jpg',
      latitude: 17.3850,
      longitude: 78.4867,
      category: 'Cultural',
      estimatedDailyBudget: 40,
    },
    {
      name: 'Queenstown',
      country: 'New Zealand',
      description: 'Adventure capital of the world, set on the shores of Lake Wakatipu and surrounded by the Remarkables mountain range. From bungee jumping to skiing, Queenstown is pure adrenaline.',
      imageUrl: 'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?w=1200',
      latitude: -45.0312,
      longitude: 168.6626,
      category: 'Adventure',
      estimatedDailyBudget: 130,
    },
    {
      name: 'Prague',
      country: 'Czech Republic',
      description: 'The City of a Hundred Spires enchants visitors with its perfectly preserved medieval architecture, magnificent Gothic cathedrals, and vibrant café culture along the banks of the Vltava River.',
      imageUrl: 'https://images.unsplash.com/photo-1541849546-216549ae216d?w=1200',
      latitude: 50.0755,
      longitude: 14.4378,
      category: 'City Breaks',
      estimatedDailyBudget: 90,
    },
    {
      name: 'Serengeti',
      country: 'Tanzania',
      description: 'The world\'s most famous wildlife sanctuary is home to the greatest animal migration on Earth. Witness millions of wildebeest, zebras, and gazelles cross the vast golden plains.',
      imageUrl: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=1200',
      latitude: -2.3333,
      longitude: 34.8333,
      category: 'Adventure',
      estimatedDailyBudget: 200,
    },
    {
      name: 'Reykjavik',
      country: 'Iceland',
      description: 'Iceland\'s quirky capital is the gateway to otherworldly landscapes: volcanic craters, geothermal hot springs, mighty waterfalls, and the magical Northern Lights in winter.',
      imageUrl: 'https://images.unsplash.com/photo-1476610182048-b716b8518aae?w=1200',
      latitude: 64.1265,
      longitude: -21.8174,
      category: 'Nature',
      estimatedDailyBudget: 160,
    },
  ];

  const destinations = [];
  for (const destData of baseDestinationsData) {
    destinations.push(await ensureDestination(destData));
  }

  console.log(`✅ Ensured ${destinations.length} base destinations`);

  // Create attractions for Hyderabad (idempotent)
  const hyderabad = destinations.find(d => d.name === 'Hyderabad')!;
  const hyderabadAttractions = await Promise.all([
    ensureAttraction({
      destinationId: hyderabad.id,
      name: 'Charminar',
      description: 'The iconic 16th-century mosque and monument, the symbol of Hyderabad. Its four minarets tower 48 metres above the bustling old city.',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Charminar_Hyderabad_1.jpg/960px-Charminar_Hyderabad_1.jpg',
      latitude: 17.3616,
      longitude: 78.4747,
      category: 'Historical',
      estimatedCost: 5,
    }),
    ensureAttraction({
      destinationId: hyderabad.id,
      name: 'Golconda Fort',
      description: 'A magnificent 16th-century fort and former diamond trading centre. Its brilliant acoustics and stunning panoramic views make it a must-visit.',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Golconda_Fort_005.jpg/960px-Golconda_Fort_005.jpg',
      latitude: 17.3833,
      longitude: 78.4011,
      category: 'Historical',
      estimatedCost: 8,
    }),
    ensureAttraction({
      destinationId: hyderabad.id,
      name: 'Salar Jung Museum',
      description: 'One of the largest one-man collections of antiques in the world, showcasing artefacts collected by Mir Yusuf Ali Khan Salar Jung III.',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Salar_Jung_Museum%2C_Hyderabad%2C_India.jpg/960px-Salar_Jung_Museum%2C_Hyderabad%2C_India.jpg',
      latitude: 17.3714,
      longitude: 78.4802,
      category: 'Museum',
      estimatedCost: 10,
    }),
    ensureAttraction({
      destinationId: hyderabad.id,
      name: 'Hussain Sagar Lake',
      description: 'A large heart-shaped lake built in 1562, featuring the iconic monolithic Buddha statue on Rock of Gibraltar island in its centre.',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Monolithic_Buddha_statue_in_Hussain_Sagar%2C_Hyderabad.jpg/960px-Monolithic_Buddha_statue_in_Hussain_Sagar%2C_Hyderabad.jpg',
      latitude: 17.4239,
      longitude: 78.4738,
      category: 'Nature',
      estimatedCost: 3,
    }),
  ]);

  // Create attractions for Bali (idempotent)
  const bali = destinations.find(d => d.name === 'Bali')!;
  const baliAttractions = await Promise.all([
    ensureAttraction({
      destinationId: bali.id,
      name: 'Tanah Lot Temple',
      description: 'An ancient Hindu shrine perched on a rocky outcrop in the sea, one of Bali\'s most iconic and photographed landmarks, especially at sunset.',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/TanahLot_2014.JPG/960px-TanahLot_2014.JPG',
      latitude: -8.6215,
      longitude: 115.0866,
      category: 'Temple',
      estimatedCost: 5,
    }),
    ensureAttraction({
      destinationId: bali.id,
      name: 'Ubud Rice Terraces',
      description: 'The breathtaking Tegallalang Rice Terraces near Ubud showcase the traditional Balinese cooperative irrigation system called Subak.',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Rice_terraces%2C_Bali.jpg/960px-Rice_terraces%2C_Bali.jpg',
      latitude: -8.4321,
      longitude: 115.2793,
      category: 'Nature',
      estimatedCost: 2,
    }),
  ]);

  console.log(`✅ Created ${hyderabadAttractions.length + baliAttractions.length} attractions`);

  // Create a demo user
  const passwordHash = await bcrypt.hash('Demo@123', 12);
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@triply.app' },
    update: {},
    create: {
      name: 'Alex Journey',
      email: 'demo@triply.app',
      passwordHash,
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
      preferredCurrency: 'USD',
      preferences: {
        create: {
          preferredTravelStyle: ['Adventure', 'Culture'],
          preferredBudget: 'MID_RANGE',
          preferredCurrency: 'USD',
        }
      }
    }
  });

  console.log(`✅ Created demo user: ${demoUser.email}`);

  // Create demo trip only if not already present for demo user
  const existingDemoTrip = await prisma.trip.findFirst({
    where: { userId: demoUser.id, name: 'Hyderabad Heritage Tour' },
  });

  if (!existingDemoTrip) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 30);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 4);

    const trip = await prisma.trip.create({
      data: {
        userId: demoUser.id,
        name: 'Hyderabad Heritage Tour',
        destinationId: hyderabad.id,
        startLocation: 'Mumbai, India',
        startDate,
        endDate,
        travellerCount: 2,
        travelType: 'COUPLE',
        travelStyle: ['Culture', 'Food'],
        transportation: ['Flight'],
        accommodation: 'MID_RANGE',
        totalBudget: 1200,
        currency: 'USD',
        status: 'UPCOMING',
      }
    });

    await prisma.itineraryDay.create({
      data: {
        tripId: trip.id,
        date: startDate,
        dayNumber: 1,
        title: 'Exploring Old City',
        activities: {
          create: [
            {
              title: 'Breakfast at Nimrah Cafe',
              description: 'Start the day with iconic Hyderabadi Irani chai and Osmania biscuits',
              startTime: '08:00',
              endTime: '09:00',
              estimatedCost: 5,
              orderIndex: 0,
              activityType: 'FOOD',
            },
            {
              title: 'Visit Charminar',
              description: 'Explore the iconic 16th-century monument and surrounding bazaars',
              attractionId: hyderabadAttractions[0].id,
              startTime: '10:00',
              endTime: '12:00',
              estimatedCost: 5,
              orderIndex: 1,
              activityType: 'ATTRACTION',
            },
            {
              title: 'Lunch at Paradise Restaurant',
              description: 'Savour the world-famous Hyderabadi Dum Biryani',
              startTime: '13:00',
              endTime: '14:30',
              estimatedCost: 15,
              orderIndex: 2,
              activityType: 'FOOD',
            },
            {
              title: 'Salar Jung Museum',
              description: 'Discover the remarkable one-man art collection',
              attractionId: hyderabadAttractions[2].id,
              startTime: '15:00',
              endTime: '17:00',
              estimatedCost: 10,
              orderIndex: 3,
              activityType: 'ATTRACTION',
            },
            {
              title: 'Hussain Sagar Lake',
              description: 'Evening stroll and boat ride to the Buddha statue',
              attractionId: hyderabadAttractions[3].id,
              startTime: '18:00',
              endTime: '20:00',
              estimatedCost: 8,
              orderIndex: 4,
              activityType: 'ATTRACTION',
            },
          ]
        }
      }
    });

    const day2Date = new Date(startDate);
    day2Date.setDate(day2Date.getDate() + 1);

    await prisma.itineraryDay.create({
      data: {
        tripId: trip.id,
        date: day2Date,
        dayNumber: 2,
        title: 'Golconda and Pearl District',
        activities: {
          create: [
            {
              title: 'Morning at Golconda Fort',
              attractionId: hyderabadAttractions[1].id,
              startTime: '08:30',
              endTime: '11:00',
              estimatedCost: 8,
              orderIndex: 0,
              activityType: 'ATTRACTION',
            },
            {
              title: 'Laad Bazaar for Pearls',
              description: 'Shop for Hyderabad\'s famous pearls and bangles',
              startTime: '14:00',
              endTime: '16:00',
              estimatedCost: 50,
              orderIndex: 1,
              activityType: 'SHOPPING',
            },
          ]
        }
      }
    });

    await prisma.expense.createMany({
      data: [
        {
          tripId: trip.id,
          category: 'Transportation',
          description: 'Flight tickets Mumbai–Hyderabad return',
          amount: 180,
          currency: 'USD',
          expenseDate: startDate,
        },
        {
          tripId: trip.id,
          category: 'Accommodation',
          description: 'Hotel stay – 4 nights',
          amount: 320,
          currency: 'USD',
          expenseDate: startDate,
        },
        {
          tripId: trip.id,
          category: 'Food',
          description: 'Meals Day 1',
          amount: 25,
          currency: 'USD',
          expenseDate: startDate,
        },
      ]
    });

    await prisma.notification.createMany({
      data: [
        {
          userId: demoUser.id,
          title: 'Trip coming up!',
          message: 'Your Hyderabad Heritage Tour starts in 30 days. Time to finalise your itinerary!',
          type: 'TRIP_REMINDER',
        },
        {
          userId: demoUser.id,
          title: 'Welcome to TRIPLY!',
          message: 'Start exploring destinations and planning your next adventure. Your journey awaits!',
          type: 'GENERAL',
        },
      ]
    });
  }

  // Seed additional global destinations (USA, India, Europe, Asia, Oceania, Africa)
  const worldDestinations = [
    {
      name: 'New York',
      country: 'United States',
      region: 'North America',
      description: 'The city that never sleeps — iconic skylines, Broadway theatres, Central Park, world-class museums and vibrant neighbourhoods.',
      imageUrl: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1200',
      latitude: 40.7128,
      longitude: -74.0060,
      category: 'City breaks',
      estimatedDailyBudget: 240,
      bestTimeToVisit: 'Apr – Jun, Sep – Nov',
      attractions: [
        { name: 'Central Park', category: 'Park', description: '843-acre urban oasis in the heart of Manhattan.', imageUrl: 'https://images.unsplash.com/photo-1534270804882-6b5048b1c1fc?w=800', latitude: 40.7829, longitude: -73.9654, estimatedCost: 0 },
        { name: 'Statue of Liberty', category: 'Landmark', description: 'Iconic copper monument and symbol of freedom in New York Harbor.', imageUrl: 'https://images.unsplash.com/photo-1605130284535-11dd9eedc58a?w=800', latitude: 40.6892, longitude: -74.0445, estimatedCost: 25 },
        { name: 'Empire State Building', category: 'Landmark', description: 'Art Deco skyscraper offering 360-degree views from its 86th-floor observatory.', imageUrl: 'https://images.unsplash.com/photo-1555109307-f7d9da25c244?w=800', latitude: 40.7484, longitude: -73.9857, estimatedCost: 44 },
      ],
    },
    {
      name: 'San Francisco',
      country: 'United States',
      region: 'North America',
      description: 'Golden Gate Bridge, historic cable cars, coastal fog, Victorian architecture and world-renowned culinary scenes.',
      imageUrl: 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=1200',
      latitude: 37.7749,
      longitude: -122.4194,
      category: 'City breaks',
      estimatedDailyBudget: 220,
      bestTimeToVisit: 'Sep – Nov',
      attractions: [
        { name: 'Golden Gate Bridge', category: 'Landmark', description: 'World-famous suspension bridge spanning the Golden Gate strait.', imageUrl: 'https://images.unsplash.com/photo-1449034446853-66c86144b0ad?w=800', latitude: 37.8199, longitude: -122.4783, estimatedCost: 0 },
        { name: 'Alcatraz Island', category: 'Historical', description: 'Historic island fortress and former federal penitentiary in SF Bay.', imageUrl: 'https://images.unsplash.com/photo-1534430480872-3498386e7856?w=800', latitude: 37.8270, longitude: -122.4230, estimatedCost: 45 },
      ],
    },
    {
      name: 'Grand Canyon',
      country: 'United States',
      region: 'North America',
      description: 'A mile-deep geological wonder carved by the Colorado River, offering dramatic sunrises, Rim trails and desert vistas.',
      imageUrl: 'https://images.unsplash.com/photo-1474044159687-1ee9f3a51722?w=1200',
      latitude: 36.1069,
      longitude: -112.1129,
      category: 'Nature',
      estimatedDailyBudget: 160,
      bestTimeToVisit: 'Mar – May, Sep – Nov',
      attractions: [
        { name: 'Mather Point', category: 'Nature', description: 'Classic South Rim overlook with sweeping canyon panoramas.', imageUrl: 'https://images.unsplash.com/photo-1527333656061-ca7adf608ae1?w=800', latitude: 36.0619, longitude: -112.1072, estimatedCost: 35 },
      ],
    },
    {
      name: 'Miami',
      country: 'United States',
      region: 'North America',
      description: 'Sun-drenched Atlantic beaches, Art Deco architecture, Latin-inspired cuisine and turquoise ocean waters.',
      imageUrl: 'https://images.unsplash.com/photo-1506966953602-c20cc11f75e3?w=1200',
      latitude: 25.7617,
      longitude: -80.1918,
      category: 'Beaches',
      estimatedDailyBudget: 195,
      bestTimeToVisit: 'Dec – Apr',
      attractions: [
        { name: 'South Beach', category: 'Beach', description: 'Iconic white-sand shoreline lined with pastel Art Deco hotels.', imageUrl: 'https://images.unsplash.com/photo-1533106497176-45ae19e68ba2?w=800', latitude: 25.7826, longitude: -80.1304, estimatedCost: 0 },
      ],
    },
    {
      name: 'Goa',
      country: 'India',
      region: 'South Asia',
      description: 'India’s coastal paradise blending golden beaches, Portuguese-era churches, spice plantations and vibrant beach shacks.',
      imageUrl: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=1200',
      latitude: 15.2993,
      longitude: 74.1240,
      category: 'Beaches',
      estimatedDailyBudget: 50,
      bestTimeToVisit: 'Nov – Feb',
      attractions: [
        { name: 'Baga Beach', category: 'Beach', description: 'Lively coastal stretch famous for water sports and sunset shacks.', imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800', latitude: 15.5553, longitude: 73.7517, estimatedCost: 0 },
        { name: 'Basilica of Bom Jesus', category: 'Landmark', description: 'UNESCO World Heritage Baroque church dating back to 1605.', imageUrl: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?w=800', latitude: 15.5009, longitude: 73.9116, estimatedCost: 0 },
      ],
    },
    {
      name: 'Jaipur',
      country: 'India',
      region: 'South Asia',
      description: 'The Pink City of Rajasthan — majestic hilltop forts, ornate royal palaces, vibrant bazaars and timeless heritage.',
      imageUrl: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=1200',
      latitude: 26.9124,
      longitude: 75.7873,
      category: 'Historical places',
      estimatedDailyBudget: 45,
      bestTimeToVisit: 'Oct – Mar',
      attractions: [
        { name: 'Hawa Mahal', category: 'Landmark', description: 'Iconic Palace of Winds with 953 intricately carved pink sandstone jharokhas.', imageUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800', latitude: 26.9239, longitude: 75.8267, estimatedCost: 5 },
        { name: 'Amber Fort', category: 'Landmark', description: 'Grand Rajput hilltop fortress overlooking Maota Lake.', imageUrl: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800', latitude: 26.9855, longitude: 75.8513, estimatedCost: 8 },
      ],
    },
    {
      name: 'Kerala',
      country: 'India',
      region: 'South Asia',
      description: 'God’s Own Country — serene palm-lined backwaters, misty Munnar tea hills, Ayurvedic retreats and coastal culture.',
      imageUrl: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=1200',
      latitude: 9.4981,
      longitude: 76.3388,
      category: 'Nature',
      estimatedDailyBudget: 55,
      bestTimeToVisit: 'Sep – Mar',
      attractions: [
        { name: 'Alleppey Backwaters', category: 'Nature', description: 'Tranquil network of lagoons and canals best explored by traditional houseboat.', imageUrl: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?w=800', latitude: 9.4981, longitude: 76.3388, estimatedCost: 30 },
      ],
    },
    {
      name: 'Mumbai',
      country: 'India',
      region: 'South Asia',
      description: 'India’s bustling coastal metropolis — Gateway of India, Marine Drive sunsets, Victorian Gothic heritage and street food.',
      imageUrl: 'https://images.unsplash.com/photo-1529253355930-ddbe423a2ac7?w=1200',
      latitude: 19.0760,
      longitude: 72.8777,
      category: 'City breaks',
      estimatedDailyBudget: 60,
      bestTimeToVisit: 'Nov – Feb',
      attractions: [
        { name: 'Gateway of India', category: 'Landmark', description: 'Monumental basalt arch overlooking the Arabian Sea at Apollo Bunder.', imageUrl: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800', latitude: 18.9220, longitude: 72.8347, estimatedCost: 0 },
      ],
    },
    {
      name: 'Ladakh',
      country: 'India',
      region: 'South Asia',
      description: 'High-altitude Himalayan desert of cobalt lakes, ancient monasteries and dramatic mountain passes.',
      imageUrl: 'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?w=1200',
      latitude: 34.1526,
      longitude: 77.5771,
      category: 'Mountains',
      estimatedDailyBudget: 55,
      bestTimeToVisit: 'May – Sep',
      attractions: [
        { name: 'Pangong Tso', category: 'Nature', description: 'High-altitude endorheic lake famous for shifting shades of blue.', imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800', latitude: 33.7595, longitude: 78.6674, estimatedCost: 10 },
      ],
    },
    {
      name: 'Paris',
      country: 'France',
      region: 'Europe',
      description: 'The City of Light — Eiffel Tower views, the Louvre, Seine riverfront cafés, patisseries and timeless romance.',
      imageUrl: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200',
      latitude: 48.8566,
      longitude: 2.3522,
      category: 'City breaks',
      estimatedDailyBudget: 200,
      bestTimeToVisit: 'Apr – Jun, Sep – Oct',
      attractions: [
        { name: 'Eiffel Tower', category: 'Landmark', description: 'Iconic wrought-iron lattice tower on the Champ de Mars.', imageUrl: 'https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?w=800', latitude: 48.8584, longitude: 2.2945, estimatedCost: 30 },
        { name: 'Louvre Museum', category: 'Museum', description: 'The world’s largest art museum, home to the Mona Lisa.', imageUrl: 'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=800', latitude: 48.8606, longitude: 2.3376, estimatedCost: 22 },
      ],
    },
    {
      name: 'Rome',
      country: 'Italy',
      region: 'Europe',
      description: 'The Eternal City — walk through 3,000 years of history from the Colosseum and Pantheon to lively piazzas and trattorias.',
      imageUrl: 'https://images.unsplash.com/photo-1552832230-cb7a11dd311b?w=1200',
      latitude: 41.9028,
      longitude: 12.4964,
      category: 'Historical places',
      estimatedDailyBudget: 165,
      bestTimeToVisit: 'Apr – Jun, Sep – Oct',
      attractions: [
        { name: 'Colosseum', category: 'Landmark', description: 'Ancient Flavian amphitheatre in the centre of Rome.', imageUrl: 'https://images.unsplash.com/photo-1555992828-ca4dbe41d294?w=800', latitude: 41.8902, longitude: 12.4922, estimatedCost: 20 },
      ],
    },
    {
      name: 'London',
      country: 'United Kingdom',
      region: 'Europe',
      description: 'Historic royal palaces, West End shows, world-famous free museums and modern riverside skylines.',
      imageUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1200',
      latitude: 51.5072,
      longitude: -0.1276,
      category: 'City breaks',
      estimatedDailyBudget: 210,
      bestTimeToVisit: 'May – Sep',
      attractions: [
        { name: 'Tower Bridge', category: 'Landmark', description: 'Iconic Victorian bascule and suspension bridge over the River Thames.', imageUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=800', latitude: 51.5055, longitude: -0.0754, estimatedCost: 15 },
      ],
    },
    {
      name: 'Tokyo',
      country: 'Japan',
      region: 'East Asia',
      description: 'Neon-lit Shibuya crossings meet peaceful Meiji shrines, Michelin-starred ramen shops and cherry blossom parks.',
      imageUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200',
      latitude: 35.6762,
      longitude: 139.6503,
      category: 'City breaks',
      estimatedDailyBudget: 160,
      bestTimeToVisit: 'Mar – May, Oct – Nov',
      attractions: [
        { name: 'Senso-ji Temple', category: 'Landmark', description: 'Tokyo’s oldest Buddhist temple in historic Asakusa.', imageUrl: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?w=800', latitude: 35.7148, longitude: 139.7967, estimatedCost: 0 },
      ],
    },
    {
      name: 'Dubai',
      country: 'United Arab Emirates',
      region: 'Middle East',
      description: 'Futuristic architecture, Burj Khalifa observation decks, golden desert safaris and luxury waterfront dining.',
      imageUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200',
      latitude: 25.2048,
      longitude: 55.2708,
      category: 'City breaks',
      estimatedDailyBudget: 210,
      bestTimeToVisit: 'Nov – Mar',
      attractions: [
        { name: 'Burj Khalifa', category: 'Landmark', description: 'The tallest building in the world with panoramic desert-to-ocean views.', imageUrl: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?w=800', latitude: 25.1972, longitude: 55.2744, estimatedCost: 45 },
      ],
    },
    {
      name: 'Singapore',
      country: 'Singapore',
      region: 'Southeast Asia',
      description: 'A futuristic garden city famed for Gardens by the Bay, hawker food culture and Marina Bay.',
      imageUrl: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=1200',
      latitude: 1.3521,
      longitude: 103.8198,
      category: 'City breaks',
      estimatedDailyBudget: 175,
      bestTimeToVisit: 'Feb – Apr',
      attractions: [
        { name: 'Gardens by the Bay', category: 'Nature', description: 'Futuristic waterfront nature park featuring the iconic Supertree Grove.', imageUrl: 'https://images.unsplash.com/photo-1508964942454-1a56651d54ac?w=800', latitude: 1.2816, longitude: 103.8636, estimatedCost: 22 },
      ],
    },
    {
      name: 'Sydney',
      country: 'Australia',
      region: 'Oceania',
      description: 'Sparkling harbour waters, the Sydney Opera House, Bondi Beach coastal walks and laid-back café culture.',
      imageUrl: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=1200',
      latitude: -33.8688,
      longitude: 151.2093,
      category: 'Beaches',
      estimatedDailyBudget: 190,
      bestTimeToVisit: 'Sep – Nov, Mar – May',
      attractions: [
        { name: 'Sydney Opera House', category: 'Landmark', description: 'Architectural masterpiece on Bennelong Point in Sydney Harbour.', imageUrl: 'https://images.unsplash.com/photo-1523428096881-5bd79d043006?w=800', latitude: -33.8568, longitude: 151.2153, estimatedCost: 30 },
      ],
    },
    {
      name: 'Cape Town',
      country: 'South Africa',
      region: 'Africa',
      description: 'Dramatic Table Mountain backdrop, penguin-dotted beaches, Cape Point cliffs and vibrant coastal neighbourhoods.',
      imageUrl: 'https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=1200',
      latitude: -33.9249,
      longitude: 18.4241,
      category: 'Adventure',
      estimatedDailyBudget: 110,
      bestTimeToVisit: 'Nov – Mar',
      attractions: [
        { name: 'Table Mountain', category: 'Nature', description: 'Flat-topped landmark overlooking Cape Town and Table Bay.', imageUrl: 'https://images.unsplash.com/photo-1576485290814-1c72aa4bbb8e?w=800', latitude: -33.9628, longitude: 18.4098, estimatedCost: 22 },
      ],
    },
  ];

  for (const item of worldDestinations) {
    const existing = await prisma.destination.findFirst({
      where: { name: item.name, country: item.country },
    });
    if (!existing) {
      await prisma.destination.create({
        data: {
          name: item.name,
          country: item.country,
          region: item.region,
          description: item.description,
          imageUrl: item.imageUrl,
          latitude: item.latitude,
          longitude: item.longitude,
          category: item.category,
          estimatedDailyBudget: item.estimatedDailyBudget,
          bestTimeToVisit: item.bestTimeToVisit,
          attractions: {
            create: item.attractions,
          },
        },
      });
    }
  }

  console.log(`✅ Created demo trip, itinerary and notifications`);
  console.log('\n🎉 Seeding complete!');
  console.log('Demo login → email: demo@triply.app | password: Demo@123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
