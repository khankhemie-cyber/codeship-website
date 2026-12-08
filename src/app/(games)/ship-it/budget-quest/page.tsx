import { BudgetQuest } from "@/components/games/budget-quest";
import { pageMetadata } from "@/lib/pageMetadata";

export const metadata = pageMetadata({
  title: "Budget Quest: Learn Loops and Money Skills, Free Coding Game",
  description: "A free coding game for kids in Grades 4–5: plan saving and spending week by week with JavaScript loops and ifs to reach a savings goal.",
  path: "/ship-it/budget-quest/",
});

export default function Page() {
  return (
    <div className="arcade-light">
      <BudgetQuest />
    </div>
  );
}
