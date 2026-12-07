import { FocusLab } from "@/components/games/focus-lab";
import { pageMetadata } from "@/lib/pageMetadata";

export const metadata = pageMetadata({
  title: "Focus Lab: Learn JavaScript Events, Free Coding Game",
  description: "A free coding game for kids in Grades 4–5: build focus timers and trackers by wiring buttons to real JavaScript variables, functions and events.",
  path: "/ship-it/focus-lab/",
});

export default function Page() {
  return (
    <div className="arcade-light">
      <FocusLab />
    </div>
  );
}
