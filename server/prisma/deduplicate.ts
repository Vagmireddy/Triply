import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ACCURATE_PHOTOS: Record<string, string> = {
  Charminar:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Charminar_Hyderabad_1.jpg/960px-Charminar_Hyderabad_1.jpg',
  'Golconda Fort':
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Golconda_Fort_005.jpg/960px-Golconda_Fort_005.jpg',
  'Salar Jung Museum':
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Salar_Jung_Museum%2C_Hyderabad%2C_India.jpg/960px-Salar_Jung_Museum%2C_Hyderabad%2C_India.jpg',
  'Hussain Sagar Lake':
    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Monolithic_Buddha_statue_in_Hussain_Sagar%2C_Hyderabad.jpg/960px-Monolithic_Buddha_statue_in_Hussain_Sagar%2C_Hyderabad.jpg',
  'Tanah Lot Temple':
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/TanahLot_2014.JPG/960px-TanahLot_2014.JPG',
  'Ubud Rice Terraces':
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Rice_terraces%2C_Bali.jpg/960px-Rice_terraces%2C_Bali.jpg',
  Hyderabad:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Charminar_Hyderabad_1.jpg/1280px-Charminar_Hyderabad_1.jpg',
};

async function main() {
  console.log('🧹 Inspecting and deduplicating TRIPLY database...');

  // 1. Deduplicate Destinations by (name + country)
  const allDests = await prisma.destination.findMany({
    include: {
      _count: { select: { trips: true, attractions: true, savedPlaces: true } },
    },
    orderBy: { id: 'asc' },
  });

  const destGroups = new Map<string, typeof allDests>();
  for (const d of allDests) {
    const key = `${d.name.trim().toLowerCase()}|${d.country.trim().toLowerCase()}`;
    const arr = destGroups.get(key) || [];
    arr.push(d);
    destGroups.set(key, arr);
  }

  let removedDests = 0;
  for (const [, group] of destGroups.entries()) {
    if (group.length <= 1) continue;

    // Prefer keeping the destination that has trips, then most attractions, then earliest ID
    const sorted = [...group].sort((a, b) => {
      if (b._count.trips !== a._count.trips) return b._count.trips - a._count.trips;
      if (b._count.attractions !== a._count.attractions) return b._count.attractions - a._count.attractions;
      return a.id.localeCompare(b.id);
    });

    const canonical = sorted[0];
    const duplicates = sorted.slice(1);

    for (const dup of duplicates) {
      // Reassign trips to canonical destination
      await prisma.trip.updateMany({
        where: { destinationId: dup.id },
        data: { destinationId: canonical.id },
      });

      // Reassign saved places (avoiding duplicates for same user)
      const dupSaved = await prisma.savedPlace.findMany({ where: { destinationId: dup.id } });
      for (const sp of dupSaved) {
        const exists = await prisma.savedPlace.findFirst({
          where: { userId: sp.userId, destinationId: canonical.id },
        });
        if (exists) {
          await prisma.savedPlace.delete({ where: { id: sp.id } });
        } else {
          await prisma.savedPlace.update({
            where: { id: sp.id },
            data: { destinationId: canonical.id },
          });
        }
      }

      // Move attractions from duplicate destination to canonical destination
      const dupAttrs = await prisma.attraction.findMany({ where: { destinationId: dup.id } });
      for (const attr of dupAttrs) {
        const existingAttr = await prisma.attraction.findFirst({
          where: {
            destinationId: canonical.id,
            name: { equals: attr.name, mode: 'insensitive' },
          },
        });
        if (existingAttr) {
          await prisma.itineraryActivity.updateMany({
            where: { attractionId: attr.id },
            data: { attractionId: existingAttr.id },
          });
          await prisma.savedPlace.updateMany({
            where: { attractionId: attr.id },
            data: { attractionId: existingAttr.id },
          });
          await prisma.attraction.delete({ where: { id: attr.id } });
        } else {
          await prisma.attraction.update({
            where: { id: attr.id },
            data: { destinationId: canonical.id },
          });
        }
      }

      await prisma.destination.delete({ where: { id: dup.id } });
      removedDests++;
      console.log(`  Removed duplicate destination: ${dup.name} (${dup.id}) -> kept ${canonical.id}`);
    }
  }

  // 2. Deduplicate Attractions within same destination
  const allAttrs = await prisma.attraction.findMany();
  const attrGroups = new Map<string, typeof allAttrs>();
  for (const a of allAttrs) {
    const key = `${a.destinationId}|${a.name.trim().toLowerCase()}`;
    const arr = attrGroups.get(key) || [];
    arr.push(a);
    attrGroups.set(key, arr);
  }
  let removedAttrs = 0;
  for (const [, group] of attrGroups.entries()) {
    if (group.length <= 1) continue;
    const canonical = group[0];
    for (const dup of group.slice(1)) {
      await prisma.itineraryActivity.updateMany({
        where: { attractionId: dup.id },
        data: { attractionId: canonical.id },
      });
      await prisma.savedPlace.updateMany({
        where: { attractionId: dup.id },
        data: { attractionId: canonical.id },
      });
      await prisma.attraction.delete({ where: { id: dup.id } });
      removedAttrs++;
    }
  }

  // 3. Deduplicate exact duplicate Trips per user (same userId + name + destinationId + startDate)
  const allTrips = await prisma.trip.findMany({
    include: {
      itineraryDays: { include: { _count: { select: { activities: true } } } },
    },
    orderBy: { createdAt: 'asc' },
  });
  const tripGroups = new Map<string, typeof allTrips>();
  for (const t of allTrips) {
    const dayStr = t.startDate.toISOString().slice(0, 10);
    const key = `${t.userId}|${t.name.trim().toLowerCase()}|${t.destinationId}|${dayStr}`;
    const arr = tripGroups.get(key) || [];
    arr.push(t);
    tripGroups.set(key, arr);
  }
  let removedTrips = 0;
  for (const [, group] of tripGroups.entries()) {
    if (group.length <= 1) continue;
    // Keep the one with the most activities
    const sorted = [...group].sort((a, b) => {
      const aActs = a.itineraryDays.reduce((s, d) => s + d._count.activities, 0);
      const bActs = b.itineraryDays.reduce((s, d) => s + d._count.activities, 0);
      return bActs - aActs;
    });
    for (const dup of sorted.slice(1)) {
      await prisma.trip.delete({ where: { id: dup.id } });
      removedTrips++;
      console.log(`  Removed duplicate trip: ${dup.name} (${dup.id})`);
    }
  }

  // 4. Patch known wrong stock photos on Destinations & Attractions with accurate photos
  for (const [name, url] of Object.entries(ACCURATE_PHOTOS)) {
    await prisma.attraction.updateMany({
      where: { name: { equals: name, mode: 'insensitive' } },
      data: { imageUrl: url },
    });
    await prisma.destination.updateMany({
      where: { name: { equals: name, mode: 'insensitive' } },
      data: { imageUrl: url },
    });
  }

  // 5. Deduplicate SavedPlaces
  const allSaved = await prisma.savedPlace.findMany({ orderBy: { createdAt: 'asc' } });
  const savedKeys = new Set<string>();
  let removedSaved = 0;
  for (const sp of allSaved) {
    const key = `${sp.userId}|${sp.destinationId || ''}|${sp.attractionId || ''}`;
    if (savedKeys.has(key)) {
      await prisma.savedPlace.delete({ where: { id: sp.id } });
      removedSaved++;
    } else {
      savedKeys.add(key);
    }
  }

  const finalDestCount = await prisma.destination.count();
  const finalTripCount = await prisma.trip.count();

  console.log(`✅ Deduplication complete!`);
  console.log(`   Removed duplicates -> Destinations: ${removedDests}, Attractions: ${removedAttrs}, Trips: ${removedTrips}, SavedPlaces: ${removedSaved}`);
  console.log(`   Clean totals -> Destinations: ${finalDestCount}, Trips: ${finalTripCount}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
