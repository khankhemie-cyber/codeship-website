import { SnackDetective } from "@/components/games/snack-detective";
import { pageMetadata } from "@/lib/pageMetadata";

export const metadata = pageMetadata({
  title: "Snack Detective: Learn JavaScript If/Else, Free Coding Game",
  description: "A free coding game for kids in Grades 4–5: write JavaScript if / else if / else rules that sort snacks, then pass the test cases and hidden mystery snacks.",
  path: "/ship-it/snack-detective/",
});

export default function Page() {
  return (
    <div className="arcade-light">
      <SnackDetective />
    </div>
  );
}
