import { Badge, Card } from "../../src";
import { REGISTRY } from "../components-registry";
import { Link } from "../router";
import { PageHeader } from "../ui/PageHeader";

export function OverviewPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Components"
        description="An opinionated React component library on Base UI + Tailwind. Pick a component to see its demos and interactive playground."
      />

      {REGISTRY.map((group) => (
        <section key={group.label} className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold tracking-wide text-quaternary uppercase">{group.label}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((item) => (
              // The Card is the surface; the Link is the hit area and carries the gutter, so the
              // whole tile is clickable. `rounded-[inherit]` keeps the hover fill inside the corner.
              <Card key={item.slug} variant="outlined" padding="none">
                <Link
                  to={`/components/${item.slug}`}
                  className="flex items-center justify-between gap-2 rounded-[inherit] p-4 transition-colors hover:bg-secondary"
                >
                  <span className="font-medium text-primary">{item.title}</span>
                  {item.status === "ready" ? (
                    <Badge color="success" variant="subtle" size="sm">
                      ready
                    </Badge>
                  ) : (
                    <Badge color="neutral" variant="subtle" size="sm">
                      soon
                    </Badge>
                  )}
                </Link>
              </Card>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
