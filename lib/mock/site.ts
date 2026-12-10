// Landing page content. Numbers here are real and provided by the founder;
// the waitlist counter is local only until the database is connected.
import type { SiteContent } from "@/lib/data/types";

export const siteContent: SiteContent = {
  contact: {
    email: "daenbyyy@gmail.com",
    linkedin: "https://www.linkedin.com/in/redmaharramli/",
    github: "https://github.com/amaharramli/Meta-Circuit-AI-Hackaton",
  },
  stats: [
    { value: "20+", label: "students tested it in the first weeks" },
    { value: "1 photo", label: "is all it needs — no install, no account" },
    { value: "3", label: "AI vision models behind each check" },
    { value: "$0", label: "for students — free while in beta" },
  ],
  steps: [
    {
      n: "01",
      title: "Snap your breadboard",
      text: "Take one photo from above with your phone. No special camera, no setup, no account.",
    },
    {
      n: "02",
      title: "AI traces every wire",
      text: "Scheme AI finds the parts, follows power, input and output paths, and checks them like a lab TA would.",
    },
    {
      n: "03",
      title: "Get the fault + the fix",
      text: "You see what is wrong, why it breaks the circuit, and the exact move to fix it. Then ask follow-up questions in chat.",
    },
  ],
  features: [
    {
      title: "Fault finder",
      text: "Flags wrong rails, floating jumpers, reversed LEDs, missing resistors and shorts, ranked by how serious they are.",
      tag: "DIAGNOSE",
    },
    {
      title: "Logic flow walk-through",
      text: "Shows the circuit as a story: power → input → output → code expectation, with a green, amber or red mark on each step.",
      tag: "EXPLAIN",
    },
    {
      title: "Follow-up chat",
      text: "“Why does my LED stay dark?” Ask in plain words and get an answer about your circuit, not a generic tutorial.",
      tag: "TEACH",
    },
    {
      title: "Built for the lab",
      text: "Works on Arduino-style projects and basic analog circuits that students build in their first electronics courses.",
      tag: "FOCUS",
    },
  ],
  roadmap: [
    {
      when: "Now",
      title: "Photo diagnosis beta",
      text: "Breadboard photo → faults, logic flow and repair tips, with follow-up chat.",
      done: true,
    },
    {
      when: "Next",
      title: "Code + circuit together",
      text: "Paste your Arduino sketch and Scheme AI checks that the code and the wiring agree.",
      done: false,
    },
    {
      when: "Next",
      title: "Azerbaijani & Russian",
      text: "Explanations in the language students actually think in.",
      done: false,
    },
    {
      when: "Later",
      title: "Lab mode for teachers",
      text: "A dashboard that shows which mistakes a whole class makes, so teachers can fix the lesson, not only the circuit.",
      done: false,
    },
  ],
  sponsorAsks: [
    {
      title: "AI compute credits",
      text: "Every diagnosis is a vision-model call. Credits keep Scheme AI free for students.",
    },
    {
      title: "University & school pilots",
      text: "Intro to a lab, a teacher or a STEM program that wants to test Scheme AI with real classes.",
    },
    {
      title: "Hardware for a test dataset",
      text: "Kits and boards to photograph hundreds of real student mistakes and make the AI more accurate.",
    },
  ],
  sponsorGets: [
    "Your logo on the site and inside the app",
    "Monthly impact report: students helped, faults found",
    "Early access to anonymised data on common student mistakes",
    "A motivated founder who ships fast",
  ],
  faq: [
    {
      q: "Is Scheme AI free?",
      a: "Yes. It is free for students during the beta. Leave your email to hear first when new features arrive.",
    },
    {
      q: "What circuits does it understand?",
      a: "Breadboard projects with Arduino-style boards, LEDs, resistors, buttons, sensors and simple analog parts. Complex PCBs are not supported yet.",
    },
    {
      q: "Do you keep my photo?",
      a: "No. Your photo is sent to the AI model only to make the diagnosis and is not stored by Scheme AI.",
    },
    {
      q: "Will it replace my teacher?",
      a: "No. Think of it as a patient lab assistant at 2 a.m. It finds the problem faster, so you have more time to learn why.",
    },
    {
      q: "How can my company or university help?",
      a: "See the “For sponsors” section, or email us directly. Compute credits, pilots and hardware all help right now.",
    },
  ],
};
