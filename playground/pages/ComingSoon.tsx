import { Link } from "../router";
import { PageHeader } from "../ui/PageHeader";

export function ComingSoon() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Coming soon" description="This component hasn't been ported to its own page yet." />
      <p className="text-sm text-fg-muted">
        In the meantime, see it on the{" "}
        <Link to="/legacy" className="font-medium text-fg-brand underline">
          All (legacy)
        </Link>{" "}
        page.
      </p>
    </div>
  );
}
