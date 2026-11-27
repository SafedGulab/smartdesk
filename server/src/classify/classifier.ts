const CATEGORIES: { category: string; keywords: string[] }[] = [
  {
    category: 'Account',
    keywords: [
      'login',
      'log in',
      'sign in',
      'password',
      'reset',
      'account',
      'locked',
      '2fa',
      'otp',
      'credentials',
      'username',
    ],
  },
  {
    category: 'Network',
    keywords: [
      'wifi',
      'wi-fi',
      'internet',
      'network',
      'vpn',
      'dns',
      'disconnect',
      'offline',
      'latency',
      'slow connection',
      'router',
    ],
  },
  {
    category: 'Hardware',
    keywords: [
      'printer',
      'monitor',
      'keyboard',
      'mouse',
      'laptop',
      'battery',
      'charger',
      'screen',
      'display',
      'usb',
      'webcam',
    ],
  },
  {
    category: 'Software',
    keywords: [
      'install',
      'update',
      'upgrade',
      'crash',
      'error',
      'bug',
      'exception',
      'freeze',
      'driver',
      'application',
      'software',
    ],
  },
  {
    category: 'Storage',
    keywords: [
      'storage',
      'quota',
      'disk',
      'space',
      'drive',
      'folder',
      'upload',
      'backup',
      'full',
    ],
  },
  {
    category: 'Email',
    keywords: ['email', 'mail', 'inbox', 'smtp', 'imap', 'outlook', 'gmail', 'attachment'],
  },
  {
    category: 'Access',
    keywords: [
      'access',
      'permission',
      'denied',
      'forbidden',
      'role',
      'authorize',
      'authorise',
      'grant',
      'revoke',
    ],
  },
  {
    category: 'Billing',
    keywords: ['billing', 'invoice', 'payment', 'charge', 'refund', 'subscription'],
  },
];

export interface Candidate {
  category: string;
  score: number;
}

export interface Suggestion {
  category: string | null;
  confidence: number;
  candidates: Candidate[];
}

function tokenize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function classify(text: string): Suggestion {
  const haystack = tokenize(text);
  if (!haystack) return { category: null, confidence: 0, candidates: [] };

  const scores = CATEGORIES.map(({ category, keywords }) => {
    let score = 0;
    for (const kw of keywords) {
      const needle = kw.toLowerCase();
      const re = new RegExp(`\\b${needle.replace(/[-\s]/g, '[\\s-]+')}\\b`);
      if (re.test(haystack)) score += 1;
    }
    return { category, score };
  }).filter((c) => c.score > 0);

  scores.sort((a, b) => b.score - a.score);

  if (scores.length === 0) return { category: null, confidence: 0, candidates: [] };

  const total = scores.reduce((sum, c) => sum + c.score, 0);
  const top = scores[0];
  return {
    category: top.category,
    confidence: top.score / total,
    candidates: scores,
  };
}
