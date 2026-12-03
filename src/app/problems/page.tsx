import { permanentRedirect } from "next/navigation";

/** The problemset moved to the home page; /problems keeps working as a redirect. */
export default function ProblemsRedirect() {
  permanentRedirect("/");
}
