// Fills the database with EXAMPLE projects. Replace them with the real ones.
// Run: npm run seed  (from /server or the root)
import 'dotenv/config';
import mongoose from 'mongoose';
import Project from './models/Project.js';

export const projects = [
  {
    title: 'Mirror of the still lake',
    slug: 'mirror-of-the-still-lake',
    images: ['works/mirror-of-the-still-lake.webp'], // rendered illustration; replace with real photos
    category: 'festival', setting: 'lake', region: 'Netherlands', location: 'Lake shore',
    year: 2026, event: 'Summer solstice gathering',
    summary: 'Floating light rings that double themselves on the water at dusk',
    story: [
      'Twelve rings of cyan light floated a few metres from the shore, anchored so they drifted slowly with the wind. As the sky darkened, the reflection on the water became as bright as the rings themselves.',
      'We kept the shore unlit so guests could walk to the edge and see both versions of the installation at once — the one in the air and the one on the lake.',
    ],
    techniques: ['LED objects', 'Wireless DMX'],
    hue: 'cyan', featured: true, order: 1,
  },
  {
    title: 'Canopy breathing',
    slug: 'canopy-breathing',
    images: ['works/canopy-breathing.webp'], // rendered illustration; replace with real photos
    category: 'festival', setting: 'forest', region: 'Germany', location: 'Woodland clearing',
    year: 2026, event: 'Night forest festival',
    summary: 'A slow green pulse through the treetops, timed to the music below',
    story: [
      'Light washed upward into the canopy and faded at the speed of a resting breath. Between sets the pulse slowed further, so the forest seemed to rest with the crowd.',
      'All fixtures were hung with tree-safe straps and removed the same night.',
    ],
    techniques: ['Uplighting', 'Audio-reactive', 'Haze'],
    hue: 'green', featured: true, order: 2,
  },
  {
    title: 'Fog garden',
    slug: 'fog-garden',
    images: ['works/fog-garden.webp'], // rendered illustration; replace with real photos
    category: 'party', setting: 'park', region: 'Netherlands', location: 'City park',
    year: 2025, event: 'Open-air party',
    summary: 'Low fog and laser planes that turned a lawn into a room without walls',
    story: [
      'Thin laser sheets sat just above a layer of low fog, so the light only became visible where the fog rose. People walking through it drew their own shapes into the beams.',
    ],
    techniques: ['Lasers', 'Low fog'],
    hue: 'mixed', featured: true, order: 3,
  },
  {
    title: 'Underpass aurora',
    slug: 'underpass-aurora',
    images: ['works/underpass-aurora.webp'], // rendered illustration; replace with real photos
    category: 'public', setting: 'urban', region: 'Belgium', location: 'City underpass',
    year: 2025, event: 'Street culture night',
    summary: 'A concrete tunnel filled with a slow-moving aurora ceiling',
    story: [
      'Projected light rolled along the curved ceiling of an underpass, bringing the colours of a northern sky into the middle of the city.',
    ],
    techniques: ['Projection mapping', 'Haze', 'Generative visuals'],
    hue: 'cyan', featured: true, order: 4,
  },
  {
    title: 'Riverbank threads',
    slug: 'riverbank-threads',
    images: ['works/riverbank-threads.webp'], // rendered illustration; replace with real photos
    category: 'party', setting: 'lake', region: 'Italy', location: 'Riverside',
    year: 2025, event: 'Sunset session',
    summary: 'Lines of light stretched between trees, mirrored in slow water',
    story: [
      'Fine strands of UV-reactive cord hung between the trees along the bank. Under blacklight they glowed green while the river carried their reflection downstream.',
    ],
    techniques: ['UV', 'Tree-safe rigging'],
    hue: 'green', order: 5,
  },
  {
    title: 'Glasshouse',
    slug: 'glasshouse',
    images: ['works/glasshouse.webp'], // rendered illustration; replace with real photos
    category: 'private', setting: 'indoor', region: 'Netherlands', location: 'Greenhouse venue',
    year: 2025, event: 'Private dinner',
    summary: 'Plants lit from inside a greenhouse so the glass walls disappeared',
    story: [
      'By lighting the plants rather than the room, the greenhouse walls dissolved into the night and the garden looked suspended in the dark.',
    ],
    techniques: ['Spot lighting', 'Projection mapping'],
    hue: 'mixed', order: 6,
  },
  {
    title: 'Pier signal',
    slug: 'pier-signal',
    images: ['works/pier-signal.webp'], // rendered illustration; replace with real photos
    category: 'festival', setting: 'lake', region: 'Italy', location: 'Lake pier',
    year: 2024, event: 'Lakeside music weekend',
    summary: 'A beam drawn across the water from the end of an old wooden pier',
    story: ['A single laser line crossed the lake at head height, slowly sweeping toward the far shore and back over the course of the night.'],
    techniques: ['Lasers', 'Haze'],
    hue: 'cyan', order: 7,
  },
  {
    title: 'Moss rooms',
    slug: 'moss-rooms',
    images: ['works/moss-rooms.webp'], // rendered illustration; replace with real photos
    category: 'party', setting: 'forest', region: 'Netherlands', location: 'Forest edge',
    year: 2024, event: 'Midsummer party',
    summary: 'Small rooms of green light hidden between the trees',
    story: ['Five lit clearings were linked by dark paths, so guests discovered each room by walking toward its glow.'],
    techniques: ['Uplighting', 'LED objects'],
    hue: 'green', order: 8,
  },
  {
    title: 'Lantern meadow',
    slug: 'lantern-meadow',
    images: ['works/lantern-meadow.webp'], // rendered illustration; replace with real photos
    category: 'private', setting: 'park', region: 'Belgium', location: 'Meadow',
    year: 2024, event: 'Wedding',
    summary: 'Hundreds of low lights that rose and dimmed with the guests',
    story: ['Small lights hidden in the grass brightened where people gathered and dimmed where the meadow was empty.'],
    techniques: ['LED objects', 'Sensors'],
    hue: 'mixed', order: 9,
  },
  {
    title: 'Courtyard tide',
    slug: 'courtyard-tide',
    images: ['works/courtyard-tide.webp'], // rendered illustration; replace with real photos
    category: 'public', setting: 'urban', region: 'Netherlands', location: 'Old courtyard',
    year: 2023, event: 'Light festival',
    summary: 'Waves of cyan rolling across old brick walls like water at night',
    story: ['A projected tide rose and fell on the courtyard walls, with the surface of the water drawn just above the visitors’ heads.'],
    techniques: ['Projection mapping', 'Generative visuals'],
    hue: 'cyan', order: 10,
  },
  {
    title: 'Reed lines',
    slug: 'reed-lines',
    images: ['works/reed-lines.webp'], // rendered illustration; replace with real photos
    category: 'festival', setting: 'lake', region: 'Netherlands', location: 'Reed bed',
    year: 2023, event: 'Wetland night walk',
    summary: 'Thin green lines tracing the reeds along a wetland path',
    story: ['Glowing lines followed the path through the reeds, low enough to guide footsteps and soft enough to keep the stars visible.'],
    techniques: ['UV', 'LED objects'],
    hue: 'green', order: 11,
  },
  {
    title: 'Hollow oak',
    slug: 'hollow-oak',
    images: ['works/hollow-oak.webp'], // rendered illustration; replace with real photos
    category: 'private', setting: 'forest', region: 'Germany', location: 'Estate garden',
    year: 2023, event: 'Private party',
    summary: 'One old oak lit from within, the only light in a dark garden',
    story: ['A single hollow oak held a slowly changing light inside its trunk. Nothing else in the garden was lit.'],
    techniques: ['Spot lighting', 'Audio-reactive'],
    hue: 'mixed', order: 12,
  },
];

export async function seed() {
  await Project.deleteMany({});
  await Project.insertMany(projects);
  console.log(`Seeded ${projects.length} projects`);
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is missing — copy server/.env.example to server/.env');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  await seed();
  await mongoose.disconnect();
}
