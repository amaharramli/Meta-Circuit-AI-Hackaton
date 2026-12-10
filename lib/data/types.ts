export type SiteContent = {
  contact: { email: string; linkedin: string; github: string };
  stats: { value: string; label: string }[];
  steps: { n: string; title: string; text: string }[];
  features: { title: string; text: string; tag: string }[];
  roadmap: { when: string; title: string; text: string; done: boolean }[];
  sponsorAsks: { title: string; text: string }[];
  sponsorGets: string[];
  faq: { q: string; a: string }[];
};
