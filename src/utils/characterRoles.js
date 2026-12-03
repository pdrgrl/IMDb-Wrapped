/**
 * Cinema & TV Character Roles
 * Generate personalized character roles based on viewing habits and preferences
 */

export const generateCharacterRole = (stats) => {
  if (!stats) return null;

  const characteristics = [];
  const ratings = [];

  // Analyze rating tendency
  if (stats.ratingTendency === 'Generous') {
    characteristics.push('generous');
    ratings.push('💫');
  } else if (stats.ratingTendency === 'Critical') {
    characteristics.push('critical');
    ratings.push('🎯');
  } else {
    characteristics.push('balanced');
    ratings.push('⚖️');
  }

  // Analyze if harsh or generous compared to IMDb
  if (stats.harsherThanAverage) {
    characteristics.push('discerning');
  } else {
    characteristics.push('appreciative');
  }

  // Analyze genre preferences
  if (stats.topGenres && stats.topGenres.length > 0) {
    const topGenre = stats.topGenres[0].name.toLowerCase();
    if (topGenre.includes('horror')) {
      characteristics.push('adrenaline-junkie');
    } else if (topGenre.includes('comedy')) {
      characteristics.push('optimistic');
    } else if (topGenre.includes('drama')) {
      characteristics.push('empathetic');
    } else if (topGenre.includes('action')) {
      characteristics.push('intense');
    } else if (topGenre.includes('thriller')) {
      characteristics.push('detective');
    } else if (topGenre.includes('sci-fi') || topGenre.includes('fantasy')) {
      characteristics.push('imaginative');
    }
  }

  // Analyze volume of watching
  if (stats.totalMovies > 500) {
    characteristics.push('film-scholar');
  } else if (stats.totalMovies > 200) {
    characteristics.push('cinephile');
  } else if (stats.totalMovies > 100) {
    characteristics.push('enthusiast');
  }

  // Analyze if they watch directors' work
  if (stats.topDirectors && stats.topDirectors[0] && stats.topDirectors[0].count > 3) {
    characteristics.push('auteur-follower');
  }

  // Determine primary role
  const role = getCharacterRole(characteristics);

  return {
    role: role.title,
    character: role.character,
    description: role.description,
    emoji: role.emoji,
    reason: explainRole(stats),
  };
};

const getCharacterRole = (characteristics) => {
  const roles = {
    'The Film Connoisseur': {
      emoji: '🍷',
      character: 'Film Connoisseur',
      description: 'A discerning taste with an appreciation for cinema as art. You know what you like and why.',
      triggers: ['discerning', 'film-scholar', 'critical'],
    },
    'The Popcorn Enthusiast': {
      emoji: '🍿',
      character: 'Popcorn Enthusiast',
      description: 'You love a good time at the movies. Action, thrills, and pure entertainment are your jam.',
      triggers: ['adrenaline-junkie', 'intense', 'enthusiast'],
    },
    'The Emotional Voyager': {
      emoji: '💭',
      character: 'Emotional Voyager',
      description: 'You connect deeply with stories. Drama, relationships, and human nature fascinate you.',
      triggers: ['empathetic', 'generous', 'appreciative'],
    },
    'The Midnight Creeper': {
      emoji: '🌙',
      character: 'Midnight Creeper',
      description: 'Horror and suspense are your bread and butter. You thrive on edge-of-your-seat moments.',
      triggers: ['adrenaline-junkie', 'detective', 'critical'],
    },
    'The Laugh Seeker': {
      emoji: '😄',
      character: 'Laugh Seeker',
      description: 'Life\'s too short for boring movies. You seek joy, humor, and good vibes.',
      triggers: ['optimistic', 'appreciative', 'balanced'],
    },
    'The Storyteller': {
      emoji: '📖',
      character: 'Storyteller',
      description: 'You appreciate narrative depth and complex characters. Every film is a journey.',
      triggers: ['auteur-follower', 'empathetic', 'balanced'],
    },
    'The Discovery Hunter': {
      emoji: '🔍',
      character: 'Discovery Hunter',
      description: 'You explore cinema across genres and eras. The thrill is in finding hidden gems.',
      triggers: ['imaginative', 'film-scholar', 'appreciative'],
    },
    'The Algorithm Breaker': {
      emoji: '⚡',
      character: 'Algorithm Breaker',
      description: 'You don\'t follow trends—you set them. Your taste is uniquely yours.',
      triggers: ['discerning', 'cinephile', 'auteur-follower'],
    },
  };

  // Score each role based on characteristics match
  let bestRole = null;
  let bestScore = 0;

  for (const [roleName, roleData] of Object.entries(roles)) {
    const score = roleData.triggers.filter(t => characteristics.includes(t)).length;
    if (score > bestScore) {
      bestScore = score;
      bestRole = { title: roleName, ...roleData };
    }
  }

  // Fallback to "The Cinephile" if no strong match
  if (!bestRole) {
    bestRole = {
      title: 'The Cinephile',
      emoji: '🎬',
      character: 'Cinephile',
      description: 'You appreciate good cinema in all its forms. Your watch history tells the story.',
    };
  }

  return bestRole;
};

// One plain line on what the role is based on, so it never feels random.
const explainRole = (stats) => {
  const parts = [];
  const topGenre = stats.topGenres?.[0]?.name;
  if (topGenre) parts.push(`${topGenre} led your year`);
  parts.push(`you average ${stats.averageRating}/10`);
  if (stats.imdbComparison === 'harsher') parts.push('you score below the IMDb crowd');
  if (stats.imdbComparison === 'generous') parts.push('you score above the IMDb crowd');
  const last = parts.pop();
  return `Because ${parts.length ? `${parts.join(', ')} and ${last}` : last}.`;
};
