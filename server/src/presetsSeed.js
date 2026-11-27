export const DEFAULT_PRESETS = [
  {
    name: 'Standard Gov Compliance',
    department: 'National Informatics & e-Governance',
    description:
      'Comprehensive government baseline masking all citizen identifiers, contact points, network endpoints, and payment instruments with typed labels.',
    redactionMode: 'full',
    typedLabels: true,
    enabledDetectors: {
      email: true,
      phone: true,
      ipv4: true,
      pan: true,
      aadhaar: true,
      creditCard: true,
    },
    isDefault: true,
  },
  {
    name: 'Financial & PCI-DSS',
    department: 'Financial Audit & Treasury',
    description:
      'Tailored for financial ledgers and payment audits; retains last-4 verification digits via partial masking while excluding non-relevant IP addresses.',
    redactionMode: 'partial',
    typedLabels: false,
    enabledDetectors: {
      email: true,
      phone: true,
      ipv4: false,
      pan: true,
      aadhaar: true,
      creditCard: true,
    },
    isDefault: true,
  },
  {
    name: 'Support Desk Minimal',
    department: 'Citizen Support Desk',
    description:
      'Applies consistent pseudonymization tokens so support analysts can trace recurring entities across logs without exposing raw PII.',
    redactionMode: 'pseudonym',
    typedLabels: true,
    enabledDetectors: {
      email: true,
      phone: true,
      ipv4: true,
      pan: false,
      aadhaar: false,
      creditCard: true,
    },
    isDefault: true,
  },
];
