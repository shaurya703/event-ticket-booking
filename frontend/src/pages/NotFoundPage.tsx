import { Link } from "react-router-dom";
import { EmptyState } from "../ui/States";

export function NotFoundPage() {
  return (
    <>
      <h1 className="sr-only">Page not found</h1>
      <EmptyState
        title="We could not find that page"
        action={
          <Link to="/" className="text-sm font-medium text-teal-800 underline underline-offset-2">
            Back to events
          </Link>
        }
      >
        The address may be mistyped, or the page may have moved.
      </EmptyState>
    </>
  );
}
