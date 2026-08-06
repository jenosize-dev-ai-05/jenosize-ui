import { Link } from "../router";
import { PageHeader } from "../ui/PageHeader";

export function NotFoundPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Not found" description="No component matches this URL." />
      <Link to="/" className="text-sm font-medium text-brand-secondary underline">
        Back to overview
      </Link>
    </div>
  );
}
