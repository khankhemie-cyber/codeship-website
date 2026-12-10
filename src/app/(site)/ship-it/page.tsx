import { ArcadeHub } from "@/components/games/arcade-hub";
import { pageMetadata } from "@/lib/pageMetadata";
import { itemListSchema } from "@/lib/schema";

const GAMES = [
  { name: "Port CODEship", url: "https://www.codeshipacademy.com/ship-it/port-codeship/", description: "Grades 4–8. 3D open-world town: climb, build your house, and program robots with real Python or JavaScript." },
  { name: "Bus Buddies Road Trip", url: "https://www.codeshipacademy.com/ship-it/bus-buddies/", description: "Ages 4–6. Picture-block coding game: sequencing, loops and debugging. No reading needed." },
  { name: "Focus Lab", url: "https://www.codeshipacademy.com/ship-it/focus-lab/", description: "Grades 4–5. Build focus timers and trackers by wiring buttons to JavaScript variables and functions." },
  { name: "Snack Detective", url: "https://www.codeshipacademy.com/ship-it/snack-detective/", description: "Grades 4–5. Write JavaScript if / else if / else rules that sort snacks, then pass the test cases." },
  { name: "Fact or Fake Feed", url: "https://www.codeshipacademy.com/ship-it/fact-or-fake-feed/", description: "Grades 4–5. Loop over a feed of posts in JavaScript to flag warning signs, then judge each post yourself." },
  { name: "Budget Quest", url: "https://www.codeshipacademy.com/ship-it/budget-quest/", description: "Grades 4–5. Plan saving and spending week by week with JavaScript loops and ifs to reach a goal." },
  { name: "Style Station", url: "https://www.codeshipacademy.com/ship-it/style-station/", description: "Grades 2–3. Style a launch-day poster with real CSS and build lists, one tap at a time." },
  { name: "Weather Wardrobe", url: "https://www.codeshipacademy.com/ship-it/weather-wardrobe/", description: "Grades 2–3. Tap to write if-then rules so every kind of weather gets the right advice." },
  { name: "Rover Rescue", url: "https://www.codeshipacademy.com/ship-it/rover-rescue/", description: "Grades 4–8. Type real JavaScript to guide a moon rover: loops, functions, conditionals, variables." },
  { name: "Prompt Pilot", url: "https://www.codeshipacademy.com/ship-it/prompt-pilot/", description: "Ages 7–10. Learn to prompt an AI clearly, ask for sources and catch AI mistakes." },
  { name: "App Studio", url: "https://www.codeshipacademy.com/ship-it/app-studio/", description: "Grades 4–8. Build your own app with events, variables and lists, then see the JavaScript." },
  { name: "Bot Trainer", url: "https://www.codeshipacademy.com/ship-it/bot-trainer/", description: "Grades 6–8. Python basics, then train a sorting robot with data and learn about AI bias." },
];

export const metadata = pageMetadata({
  title: "Ship It! Arcade: Free Coding Games for Kids",
  description:
    "Free coding and AI games for kids: drive a bus with picture blocks (ages 4–6), style a poster with CSS, write real JavaScript to rescue a moon rover, sort snacks or plan a budget, learn to prompt and fact-check AI, build your own app, or train an AI robot. No sign-up, nothing to install.",
  path: "/ship-it/",
});

export default function ShipItPage() {
  return (
    <div className="ship-it">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema(GAMES)) }} />
      <ArcadeHub />
    </div>
  );
}
