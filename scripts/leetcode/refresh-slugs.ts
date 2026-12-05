import { writeFileSync } from "node:fs";
import { fetchIndex, INDEX_PATH } from "./slugs";

fetchIndex().then((index) => {
  writeFileSync(INDEX_PATH, JSON.stringify(index) + "\n");
  console.log(
    "wrote " + index.problems.length + " of " + index.total + " problems to " + INDEX_PATH,
  );
});
