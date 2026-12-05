import { createFileRoute, useRouter } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { createItem, deleteItem, getItems } from "../server/api";

export const Route = createFileRoute("/")({
  loader: () => getItems(),
  component: Dashboard,
});

function Dashboard() {
  const items = Route.useLoaderData();
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await createItem({ data: { name } });
      setName("");
      await router.invalidate();
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(id: number) {
    await deleteItem({ data: id });
    await router.invalidate();
  }

  return (
    <>
      <h1>Admin Dashboard</h1>
      <form onSubmit={onSubmit}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New item name" />
        <button type="submit" disabled={busy}>
          Add
        </button>
      </form>
      <p className="muted">{items.length} item(s)</p>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name}{" "}
            <button type="button" onClick={() => onDelete(item.id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
