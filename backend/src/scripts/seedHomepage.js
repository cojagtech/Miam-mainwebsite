/**
 * One-time seed script — creates all 7 homepage collections
 * (homepage_hero, homepage_values, homepage_programs, homepage_impact,
 * homepage_stories, homepage_partners, homepage_cta) with real starter
 * content taken from the actual public homepage sections.
 *
 * Run this once:
 *   node src/scripts/seedHomepage.js
 *
 * It connects using the same MONGO_URI as your server (from .env), so
 * whatever database your app normally talks to is exactly where these
 * collections will appear.
 */
const mongoose = require('mongoose');
const env = require('../config/env');
const logger = require('../utils/logger');
const sectionModels = require('../models/homepage');

const seedData = {
  hero: {
    kicker: '80G · 12A · NITI Aayog Registered NGO',
    sanskritValues: ['मानवता', 'संस्कृति', 'संस्कार'],
    title: 'Empowering Communities.\nRestoring Nature.\nCreating Sustainable Futures.',
    subtitle: '',
    body: 'MIAM Charitable Trust is dedicated to empowering tribal and rural communities through sustainable development, education, environment conservation and community well-being.',
    media: { url: '/Frontend/assets/logo/miam-logo.png', alt: 'MIAM Charitable Trust' },
    video: { url: '/Frontend/assets/video/hero-video.mp4' },
    badges: [
      { icon: 'shield', label: '80G Certified' },
      { icon: 'verified_user', label: '12A Registered' },
      { icon: 'account_balance', label: 'NITI Aayog' },
      { icon: 'public', label: 'Pan-India Operations' },
    ],
    primaryCta: { label: 'Support Our Mission', url: '#donate', icon: 'favorite' },
    secondaryCta: { label: 'Know More About MIAM', url: '#about', icon: 'info' },
  },

  values: {
    eyebrow: 'Our Philosophy',
    heading: 'Our Guiding Values',
    body: "Three timeless pillars guide every initiative we undertake — from tribal youth coaching to wildlife conservation and women's empowerment.",
    blocks: [
      { hindi: 'मानवता', title: 'Manvata', subtitle: 'Humanity', icon: 'favorite_border', body: 'Compassion in action, uplifting lives and strengthening communities with dignity and care.' },
      { hindi: 'संस्कृति', title: 'Sanskruti', subtitle: 'Culture', icon: 'temple_hindu', body: 'Preserving heritage and traditions while empowering communities to thrive in a changing world.' },
      { hindi: 'संस्कार', title: 'Sanskar', subtitle: 'Values', icon: 'auto_awesome', body: 'Nurturing integrity, responsibility, and respect to build a stronger future for generations.' },
    ],
  },

  programs: {
    eyebrow: 'What We Do',
    heading: 'Our Five Key Programs',
    body: 'Five focused missions, radiating from our core values — each designed to create measurable, lasting change in the most vulnerable communities.',
    blocks: [
      { title: 'Environment', icon: 'eco', body: 'Conserving forests & promoting biodiversity through large-scale plantation drives, wildlife sanctuary restoration, and community-led conservation.', image: { url: '/Frontend/assets/Key Program/Environment.jpeg', alt: 'MIAM Environment Programme' }, link: { label: 'Explore More', url: '#' } },
      { title: 'Women Empowerment', icon: 'woman', body: 'Building livelihoods & independence for tribal and rural women through skill training, nursery cooperatives, and leadership development programmes.', image: { url: '/Frontend/assets/Key Program/Women Empowermen.jpeg', alt: 'MIAM Women Empowerment Programme' }, link: { label: 'Explore More', url: '#' } },
      { title: 'Education & Youth Development', icon: 'school', body: 'Nurturing young minds for a brighter tomorrow — free career academies, library hubs, and government exam coaching for tribal youth.', image: { url: '/Frontend/assets/Key Program/Education & Youth Development.jpeg', alt: 'MIAM Education & Youth Development' }, link: { label: 'Explore More', url: '#' } },
      { title: 'Community Wellbeing & Culture', icon: 'diversity_3', body: 'Strengthening health, awareness & inclusion through festivals, elder care, sports tournaments, and cultural heritage preservation.', image: { url: '/Frontend/assets/Key Program/Community Wellbeing & Culture.jpeg', alt: 'MIAM Community Wellbeing & Culture' }, link: { label: 'Explore More', url: '#' } },
      { title: 'Human–Animal Coexistence', icon: 'pets', body: 'Promoting harmony between all life — rescue, vaccination, daily feeding, sterilization drives, and snake-awareness workshops across India.', image: { url: '/Frontend/assets/Key Program/Human-Animal Coexistence.jpeg', alt: 'MIAM Human-Animal Coexistence' }, link: { label: 'Explore More', url: '#' } },
    ],
  },

  impact: {
    eyebrow: 'Real Numbers, Real Change',
    heading: 'Our Impact at a Glance',
    body: 'Every number below represents a life touched, a forest nurtured, or a future brightened — verified from field reports across India.',
    blocks: [
      { title: 'Trees Planted', icon: 'park', value: 500000, suffix: '+' },
      { title: 'Women Empowered', icon: 'woman', value: 300, suffix: '+' },
      { title: 'Students Supported', icon: 'school', value: 500, suffix: '+' },
      { title: 'Villages Reached', icon: 'location_on', value: 40, suffix: '+' },
      { title: 'Lives Touched', icon: 'favorite', value: 1000, suffix: '+' },
    ],
  },

  stories: {
    eyebrow: 'From the Ground',
    heading: 'Stories of Change',
    body: "Real voices, real impact. Watch how MIAM's work is transforming lives in tribal and rural communities across India.",
    blocks: [
      { image: { url: 'https://www.youtube.com/embed/0LBnANv0U88' }, link: { url: 'https://youtube.com/shorts/0LBnANv0U88' }, body: 'Tribal youth share how free career coaching changed their families.' },
      { image: { url: 'https://www.youtube.com/embed/T7XUdTQ3kbc' }, link: { url: 'https://youtube.com/shorts/T7XUdTQ3kbc' }, body: 'Women from Gadchiroli speak about economic independence.' },
      { image: { url: 'https://www.youtube.com/embed/wXv2GYWLcBw' }, link: { url: 'https://youtube.com/shorts/wXv2GYWLcBw' }, body: 'Chaprala Wildlife Sanctuary — restoring forest cover.' },
    ],
    link: { label: 'View All Stories on YouTube', url: 'https://www.youtube.com/@miamcharitabletrust' },
  },

  partners: {
    heading: 'Our Partners in Impact',
    link: { label: 'Explore CSR Partnerships', url: '#csr' },
  },

  cta: {
    eyebrow: 'Make a Difference Today',
    heading: 'Together We Can Create Lasting Change',
    body: 'Support education, livelihoods, environment and community development. Every action — big or small — makes a difference in the lives of those who need it most.',
    primaryCta: { label: 'Donate Now', url: '#donate-now', icon: 'favorite' },
    secondaryCta: { label: 'Partner With Us', url: '#csr', icon: 'handshake' },
    blocks: [
      { title: '80G Tax Exempt', icon: 'shield' },
      { title: '12A Certified', icon: 'verified_user' },
      { title: 'NITI Aayog UID', icon: 'account_balance' },
      { title: 'Secure & Transparent', icon: 'lock' },
    ],
  },
};

async function run() {
  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(env.mongoUri);
  logger.info(`MongoDB connected: ${connection.connection.host}/${connection.connection.name}`);

  for (const [key, Model] of Object.entries(sectionModels)) {
    const existing = await Model.findOne({});
    if (existing) {
      logger.info(`Skipped ${key} — collection already has a document.`);
      continue;
    }
    await Model.create(seedData[key]);
    logger.info(`Seeded ${key} → collection created with starter content.`);
  }

  await mongoose.disconnect();
  logger.info('Done. All 7 homepage collections now exist.');
}

run().catch((err) => {
  logger.error('Seed failed:', err);
  process.exit(1);
});
