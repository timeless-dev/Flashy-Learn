"use client";

import { useState } from "react";
import { toast } from "sonner";
import { getUsers, renamePlayer, setBlocked, type UserRow } from "@/lib/admin";
import { counted } from "@/lib/admin-figures";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Badge } from "../ui/primitives";
import { PageTitle } from "./admin-nav";
import { Confirm } from "./confirm";
import { ErrorNote, Field, INPUT, Pager, readPage, SearchBox, SubmitButton, useAction } from "./form";
import { dateOnly, languageName } from "./names";
import { Loaded, useAdmin, useQuery } from "./use-admin";

const who = (u: UserRow) => u.email ?? u.nickname ?? "this account";

export function Users() {
  const { params, set } = useQuery();
  const search = params.get("q") ?? "";
  const page = readPage(params.get("page"));
  const users = useAdmin(`${page}|${search}`, () => getUsers(search, page));
  const [blocking, setBlocking] = useState<UserRow | null>(null);
  const [renaming, setRenaming] = useState<UserRow | null>(null);
  const { busy, run } = useAction();

  return (
    <>
      <PageTitle title="Users" hint={users.last ? `${counted(users.last.total, search ? "match" : "account", search ? "matches" : "accounts")}.` : undefined}>
        <SearchBox label="Search email or nickname" value={search} onSearch={(q) => set({ q: q || null, page: null })} className="w-full sm:w-80" />
      </PageTitle>
      <Loaded from={users}>
        {({ rows, total }) => (
          <>
            {rows.length === 0 ? (
              <p className="surface p-10 text-center text-slate-600">{search ? "Nobody matches that search." : "Nobody has signed up yet."}</p>
            ) : (
              <ul className="surface divide-y divide-slate-100">
                {rows.map((u) => (
                  <li key={u.id} className="gap-6 p-4 sm:px-6 lg:flex lg:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="min-w-0 font-bold text-ink [overflow-wrap:anywhere]">{u.email ?? "No email"}</span>
                        {u.admin && <Badge className="bg-lemon text-ink">Admin</Badge>}
                        {u.blocked && <Badge className="bg-pop-rose text-ink">Blocked</Badge>}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        {u.nickname && (
                          <>
                            Plays as <span className="font-medium text-ink">{u.nickname}</span>
                            {u.locked && " (name locked)"}.{" "}
                          </>
                        )}
                        {u.words > 0 ? `${counted(u.words, "word")} learned` : "No words learned yet"}
                        {u.languages.length > 0 && ` in ${u.languages.map(languageName).join(", ")}`}.
                      </p>
                    </div>
                    <p className="mt-1 text-sm text-slate-600 lg:mt-0 lg:w-56">
                      Joined {dateOnly(u.joined)}
                      <br />
                      {u.last_active ? `Last active ${dateOnly(u.last_active)}` : "Never active"}
                    </p>
                    <div className="mt-3 flex gap-2 lg:mt-0 lg:w-48 lg:justify-end">
                      {u.nickname && (
                        <Button variant="outline" size="sm" className="h-9" onClick={() => setRenaming(u)}>
                          Rename
                        </Button>
                      )}
                      {!u.admin && (
                        <Button variant={u.blocked ? "outline" : "danger"} size="sm" className="h-9" onClick={() => setBlocking(u)}>
                          {u.blocked ? "Unblock" : "Block"}
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Pager page={page} total={total} onPage={(p) => set({ page: p ? String(p + 1) : null }, "push")} />
          </>
        )}
      </Loaded>

      {blocking && (
        <Confirm
          title={blocking.blocked ? "Unblock account?" : "Block account?"}
          action={blocking.blocked ? "Unblock" : "Block"}
          busy={busy}
          onClose={() => setBlocking(null)}
          onConfirm={() =>
            run(() => setBlocked(blocking.id, !blocking.blocked), {
              say: `${who(blocking)} is ${blocking.blocked ? "unblocked" : "blocked"}.`,
              then: () => {
                setBlocking(null);
                users.reload();
              },
            })
          }
        >
          {blocking.blocked ? (
            <>
              <b className="text-ink">{who(blocking)}</b> can sign in again and returns to the leaderboard.
            </>
          ) : (
            <>
              <b className="text-ink">{who(blocking)}</b> is signed out everywhere, can’t sign in and leaves the leaderboard. Their progress is kept. A page they have open can keep working for up to an hour.
            </>
          )}
        </Confirm>
      )}
      {renaming && (
        <Rename
          user={renaming}
          onClose={() => setRenaming(null)}
          onDone={() => {
            setRenaming(null);
            users.reload();
          }}
        />
      )}
    </>
  );
}

function Rename({ user, onClose, onDone }: { user: UserRow; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(user.nickname ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      toast.success(`Renamed to ${await renamePlayer(user.id, name)}.`);
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Dialog title="Rename player" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Nickname" hint={`${who(user)} can’t change it back afterwards.`}>
          {(p) => <input {...p} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={20} autoComplete="off" className={`${INPUT} h-11`} />}
        </Field>
        {error && <ErrorNote>{error}</ErrorNote>}
        <SubmitButton busy={busy}>Save and lock</SubmitButton>
      </form>
    </Dialog>
  );
}
