import { createFileRoute } from "@tanstack/react-router";
import { getItems } from "../server/api";

export const Route = createFileRoute("/")({
  loader: () => getItems(),
  component: Home,
});

function Home() {
  const items = Route.useLoaderData();
  return (
    <>
      <h1>Client</h1>
      <p className="muted">Items served by the Bun API.</p>
      {items.length === 0 ? (
        <p>No items yet. Add some from the admin dashboard.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id}>{item.name}</li>
          ))}
        </ul>
      )}
    </>
  );
}
