import { DEFAULT_SECTION_CONFIG } from '@/lib/constants';

export const defaultTrackSettings = {
  dev: {
    track: 'dev',
    hero: {
      name: 'Ulio',
      role: 'Full-Stack Developer & UI Engineer',
      subtitle: 'Shipping clear product systems, polished interfaces, and reliable full-stack builds.',
      ctas: [
        { label: 'View Projects', url: '/ulio/dev#featuredProjects' },
        { label: 'Contact', url: 'mailto:hello@ulio.dev' }
      ]
    },
    sectionVisibility: DEFAULT_SECTION_CONFIG.dev.visibility,
    sectionOrder: DEFAULT_SECTION_CONFIG.dev.order,
    socialLinks: [
      { label: 'GitHub', url: 'https://github.com/ulio' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ulio' },
      { label: 'Email', url: 'mailto:hello@ulio.dev' }
    ],
    featuredProjectIds: [],
    theme: {
      accentColor: '#86cb47'
    },
    about: {
      heading: 'About',
      body:
        'I build digital products end to end: product direction, interface systems, application architecture, and launch-ready delivery. The focus is fast iteration without sacrificing maintainability, accessibility, or visual polish.'
    }
  },
  sc: {
    track: 'sc',
    hero: {
      name: 'Ulio',
      role: 'Cybersecurity Engineer',
      subtitle: 'Focused on defensive security, cloud hardening, and resilient operational controls.',
      ctas: [
        { label: 'View Labs', url: '/ulio/sc#securityProjects' },
        { label: 'Contact', url: 'mailto:security@ulio.dev' }
      ]
    },
    sectionVisibility: DEFAULT_SECTION_CONFIG.sc.visibility,
    sectionOrder: DEFAULT_SECTION_CONFIG.sc.order,
    socialLinks: [
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ulio-security' },
      { label: 'GitHub', url: 'https://github.com/ulio-security' },
      { label: 'Email', url: 'mailto:security@ulio.dev' }
    ],
    featuredProjectIds: [],
    theme: {
      accentColor: '#72bf57'
    },
    about: {
      heading: 'Approach',
      body:
        'I focus on practical defensive engineering: reduce attack surface, improve detection quality, harden cloud infrastructure, and turn security controls into repeatable operational systems.'
    }
  }
};

export const defaultGlobalSettings = {
  key: 'global',
  identity: {
    name: 'Ulio',
    email: 'hello@ulio.dev',
    phone: '+1 (415) 555-0147',
    location: 'San Francisco, CA',
    tagline: 'Full-stack product engineering and defensive security.'
  },
  contact: {
    website: 'https://ulio.dev',
    github: 'https://github.com/ulio',
    linkedin: 'https://www.linkedin.com/in/ulio'
  }
};

export const defaultFooterLinks = {
  dev: {
    track: 'dev',
    links: [
      { label: 'Featured Projects', url: '/ulio/dev#featuredProjects' },
      { label: 'Technical Capabilities', url: '/ulio/dev#technicalCapabilities' },
      { label: 'Contact', url: 'mailto:hello@ulio.dev' }
    ]
  },
  sc: {
    track: 'sc',
    links: [
      { label: 'Security Projects', url: '/ulio/sc#securityProjects' },
      { label: 'Certifications', url: '/ulio/sc#certifications' },
      { label: 'Disclosure', url: 'mailto:security@ulio.dev' }
    ]
  }
};

export const defaultProjects = {
  dev: [
    {
      track: 'dev',
      title: 'Signalboard Analytics',
      slug: 'signalboard-analytics',
      summary:
        'A metrics-first product dashboard for growth teams, combining real-time reporting, role-based views, and a flexible component library.',
      tags: ['Next.js', 'Dashboards', 'Design Systems'],
      status: 'published',
      featured: true,
      coverImage: {
        url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80'
      },
      blocks: [
        {
          id: 'signalboard-heading',
          type: 'heading',
          data: {
            level: 2,
            text: 'Overview'
          }
        },
        {
          id: 'signalboard-p1',
          type: 'paragraph',
          data: {
            text:
              'Signalboard was built to give product and revenue teams a fast, legible command center for campaign performance, retention, and conversion insights.'
          }
        },
        {
          id: 'signalboard-list',
          type: 'list',
          data: {
            style: 'bulleted',
            items: ['Reusable dashboard components', 'Role-aware data views', 'Performance-focused rendering']
          }
        },
        {
          id: 'signalboard-callout',
          type: 'callout',
          data: {
            text: 'Shipped with a documented UI system so new dashboards could be composed without redesigning patterns.'
          }
        }
      ]
    },
    {
      track: 'dev',
      title: 'Cartflow Commerce',
      slug: 'cartflow-commerce',
      summary:
        'A conversion-focused storefront experience with editorial landing pages, curated checkout flows, and modular merchandising blocks.',
      tags: ['E-Commerce', 'UX', 'Headless CMS'],
      status: 'published',
      featured: true,
      coverImage: {
        url: 'https://images.unsplash.com/photo-1556740749-887f6717d7e4?auto=format&fit=crop&w=1200&q=80'
      },
      blocks: [
        {
          id: 'cartflow-heading',
          type: 'heading',
          data: {
            level: 2,
            text: 'Problem'
          }
        },
        {
          id: 'cartflow-p1',
          type: 'paragraph',
          data: {
            text:
              'The goal was to increase checkout completion while preserving a premium brand feel across mobile and desktop shopping paths.'
          }
        },
        {
          id: 'cartflow-code',
          type: 'codeBlock',
          data: {
            language: 'tsx',
            code: "const checkoutSteps = ['cart', 'shipping', 'payment', 'review'];"
          }
        }
      ]
    },
    {
      track: 'dev',
      title: 'Atlas Content Studio',
      slug: 'atlas-content-studio',
      summary:
        'An internal content operations platform for managing media, structured campaign modules, and editorial publishing workflows.',
      tags: ['Admin UX', 'MongoDB', 'Workflow'],
      status: 'published',
      featured: true,
      coverImage: {
        url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80'
      },
      blocks: [
        {
          id: 'atlas-heading',
          type: 'heading',
          data: {
            level: 2,
            text: 'Outcome'
          }
        },
        {
          id: 'atlas-p1',
          type: 'paragraph',
          data: {
            text:
              'Atlas reduced content turnaround by turning loosely defined publishing tasks into reusable workflow steps with clear editorial ownership.'
          }
        },
        {
          id: 'atlas-divider',
          type: 'divider',
          data: {}
        },
        {
          id: 'atlas-callout',
          type: 'callout',
          data: {
            text: 'Designed to feel operationally calm for teams that spend all day inside admin surfaces.'
          }
        }
      ]
    }
  ],
  sc: [
    {
      track: 'sc',
      title: 'Cloud Perimeter Hardening',
      slug: 'cloud-perimeter-hardening',
      summary:
        'A practical AWS hardening initiative covering IAM boundary cleanup, network segmentation, logging coverage, and guardrail enforcement.',
      tags: ['AWS', 'IAM', 'Hardening'],
      status: 'published',
      featured: true,
      coverImage: {
        url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80'
      },
      blocks: [
        {
          id: 'cloud-hardening-heading',
          type: 'heading',
          data: {
            level: 2,
            text: 'Scope'
          }
        },
        {
          id: 'cloud-hardening-p1',
          type: 'paragraph',
          data: {
            text:
              'This engagement focused on reducing privilege sprawl, enforcing visibility across accounts, and tightening network exposure without disrupting delivery teams.'
          }
        },
        {
          id: 'cloud-hardening-list',
          type: 'list',
          data: {
            style: 'bulleted',
            items: ['IAM policy consolidation', 'CloudTrail and GuardDuty coverage', 'Security group review program']
          }
        }
      ]
    },
    {
      track: 'sc',
      title: 'Phishing Detection Lab',
      slug: 'phishing-detection-lab',
      summary:
        'A mail-analysis workflow for triaging suspicious messages, extracting indicators, and improving internal detection playbooks.',
      tags: ['Detection', 'Email Security', 'IR'],
      status: 'published',
      featured: true,
      coverImage: {
        url: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1200&q=80'
      },
      blocks: [
        {
          id: 'phishing-heading',
          type: 'heading',
          data: {
            level: 2,
            text: 'Workflow'
          }
        },
        {
          id: 'phishing-p1',
          type: 'paragraph',
          data: {
            text:
              'The lab standardizes how suspicious emails are captured, analyzed, and converted into reusable detections for the broader environment.'
          }
        },
        {
          id: 'phishing-callout',
          type: 'callout',
          data: {
            text: 'The emphasis is repeatable analyst workflows, not one-off investigations.'
          }
        }
      ]
    },
    {
      track: 'sc',
      title: 'Kubernetes Runtime Audit',
      slug: 'kubernetes-runtime-audit',
      summary:
        'A runtime review for cluster workloads covering container posture, secrets exposure, admission controls, and incident recovery paths.',
      tags: ['Kubernetes', 'Runtime Security', 'Containers'],
      status: 'published',
      featured: true,
      coverImage: {
        url: 'https://images.unsplash.com/photo-1518773553398-650c184e0bb3?auto=format&fit=crop&w=1200&q=80'
      },
      blocks: [
        {
          id: 'k8s-heading',
          type: 'heading',
          data: {
            level: 2,
            text: 'Highlights'
          }
        },
        {
          id: 'k8s-p1',
          type: 'paragraph',
          data: {
            text:
              'The review identified high-value runtime gaps, then translated them into deployment guardrails, image policies, and response-ready runbooks.'
          }
        },
        {
          id: 'k8s-code',
          type: 'codeBlock',
          data: {
            language: 'yaml',
            code: 'allowPrivilegeEscalation: false\nreadOnlyRootFilesystem: true'
          }
        }
      ]
    }
  ]
};

export const defaultSkillCatalog = {
  dev: [
    {
      key: 'interface-systems',
      sectionKey: 'technicalCapabilities',
      title: 'Interface Systems',
      description: 'Building scalable front-end systems with clarity, consistency, and strong visual hierarchy.',
      order: 0,
      skills: [
        { name: 'Next.js App Router', proficiency: 'Advanced' },
        { name: 'Design Systems', proficiency: 'Advanced' },
        { name: 'Responsive UI Engineering', proficiency: 'Advanced' },
        { name: 'Accessibility Patterns', proficiency: 'Strong' }
      ]
    },
    {
      key: 'product-delivery',
      sectionKey: 'technicalCapabilities',
      title: 'Product Delivery',
      description: 'Bridging product thinking and implementation detail across the stack.',
      order: 1,
      skills: [
        { name: 'API Design', proficiency: 'Advanced' },
        { name: 'MongoDB Data Modeling', proficiency: 'Strong' },
        { name: 'Performance Optimization', proficiency: 'Strong' },
        { name: 'CI/CD Workflows', proficiency: 'Strong' }
      ]
    }
  ],
  sc: [
    {
      key: 'defensive-engineering',
      sectionKey: 'coreSecurityCapabilities',
      title: 'Defensive Engineering',
      description: 'Controls and operating patterns that reduce risk without blocking delivery.',
      order: 0,
      skills: [
        { name: 'Threat Modeling', proficiency: 'Advanced' },
        { name: 'IAM Hardening', proficiency: 'Advanced' },
        { name: 'Detection Engineering', proficiency: 'Strong' },
        { name: 'Incident Response', proficiency: 'Strong' }
      ]
    },
    {
      key: 'cloud-security-stack',
      sectionKey: 'toolsFrameworks',
      title: 'Tools & Frameworks',
      description: 'Practical cloud and platform tooling for secure operations.',
      order: 1,
      skills: [
        { name: 'AWS Security Controls', proficiency: 'Advanced' },
        { name: 'Terraform Guardrails', proficiency: 'Strong' },
        { name: 'Kubernetes Security', proficiency: 'Strong' },
        { name: 'EDR / XDR Tooling', proficiency: 'Strong' }
      ]
    }
  ]
};

export const defaultCertifications = [
  {
    track: 'sc',
    title: 'CompTIA Security+',
    issuer: 'CompTIA',
    issuedOn: new Date('2023-06-15'),
    credentialUrl: 'https://www.comptia.org/certifications/security',
    order: 0,
    status: 'published'
  },
  {
    track: 'sc',
    title: 'AWS Certified Security - Specialty',
    issuer: 'Amazon Web Services',
    issuedOn: new Date('2024-02-12'),
    credentialUrl: 'https://aws.amazon.com/certification/certified-security-specialty/',
    order: 1,
    status: 'published'
  },
  {
    track: 'sc',
    title: 'Microsoft Azure Security Engineer Associate',
    issuer: 'Microsoft',
    issuedOn: new Date('2024-09-01'),
    credentialUrl: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-security-engineer/',
    order: 2,
    status: 'published'
  }
];
