import { isAchievementVisible } from "@/config/features";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Search, Share2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useProfile } from "@/hooks/use-game";
import { useFormat } from "@/hooks/use-format";
import {
  FRIEND_REQUEST_DAILY_LIMIT,
  inviteLink,
  useFriendProfile,
  useFriends,
  useSearchUsers,
  useSocialAction,
  type SocialCard,
} from "@/hooks/use-social";
import { friendErrorKey } from "./errors";
import { LevelLine, UserAvatar, useTitleFor } from "./Bits";

function useErr() {
  const { t } = useTranslation();
  return (e: unknown) => toast.error(t(friendErrorKey((e as Error).message)));
}

export function InviteBox() {
  const { t } = useTranslation();
  const { data: profile } = useProfile();
  const username = profile?.username;
  if (!username) return null;
  const link = inviteLink(username);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t("social.invite.copied"));
    } catch {
      toast.error(t("errors.generic"));
    }
  }
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: t("app.name"), text: t("social.invite.shareText"), url: link });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    await copy();
  }
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <p className="text-xs uppercase tracking-normal text-accent">{t("social.invite.yourUsername")}</p>
      <p className="mt-1 font-display text-2xl font-semibold">@{username}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="neon" onClick={share}><Share2 /> {t("social.invite.share")}</Button>
        <Button variant="outline" onClick={copy}><Copy /> {t("social.invite.copy")}</Button>
      </div>
    </section>
  );
}

function SearchBox({ sentToday }: { sentToday: number }) {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const { data: results = [], isFetching } = useSearchUsers(q);
  const send = useSocialAction<{ _username: string }>("send_friend_request");
  const err = useErr();
  const left = Math.max(FRIEND_REQUEST_DAILY_LIMIT - sentToday, 0);
  return (
    <section className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value.replace(/\s/g, ""))}
          placeholder={t("social.friends.searchPlaceholder")}
          aria-label={t("social.friends.searchPlaceholder")}
          className="h-12 pl-9"
          autoCapitalize="none"
        />
      </div>
      <p className="text-xs text-muted-foreground">{t("social.friends.requestsLeft", { count: left })}</p>
      {q.trim().length >= 2 && (
        <ul className="space-y-2" aria-busy={isFetching}>
          {results.length === 0 && !isFetching && <li className="text-sm text-muted-foreground">{t("social.friends.noResults")}</li>}
          {results.map((u) => (
            <li key={u.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
              <UserAvatar avatar={u.avatar} frame={u.moldura} />
              <span className="flex-1 truncate font-semibold">@{u.username}</span>
              {u.relation === "none" || u.relation === "incoming" ? (
                <Button
                  size="sm"
                  variant="neon"
                  disabled={send.isPending || left === 0}
                  onClick={() =>
                    send.mutate({ _username: u.username ?? "" }, {
                      onSuccess: (r) => toast.success(t(`social.friends.status.${String(r?.["status"] ?? "sent")}`)),
                      onError: err,
                    })
                  }
                >
                  <UserPlus /> {u.relation === "incoming" ? t("social.friends.accept") : t("social.friends.add")}
                </Button>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {u.relation === "friend" ? t("social.friends.isFriend") : t("social.friends.status.already_sent")}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FriendDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const titleFor = useTitleFor();
  const { data: p, isLoading } = useFriendProfile(id);
  const remove = useSocialAction<{ _user: string }>("remove_friend");
  const block = useSocialAction<{ _user: string }>("block_user");
  const invite = useSocialAction<{ _user: string }>("invite_partner");
  const err = useErr();
  const stats: { k: string; v: string; icon: string }[] = p && !p.privado
    ? [
        { k: "streak.current", v: num(p.streak ?? 0), icon: "🔥" },
        { k: "streak.record", v: num(p.recorde ?? 0), icon: "🏆" },
        { k: "social.weekXp", v: num(p.xp_semana ?? 0), icon: "⚡" },
        { k: "social.weekDays", v: `${num(p.dias_semana ?? 0)}/7`, icon: "📅" },
      ]
    : [];
  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-xl border-border bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="sr-only">{t("social.friends.profile")}</DialogTitle>
          <DialogDescription className="sr-only">{t("social.friends.profileHint")}</DialogDescription>
        </DialogHeader>
        {isLoading || !p ? (
          <div className="h-48 animate-pulse rounded-lg bg-surface" />
        ) : (
          <div className="space-y-5 text-center">
            <UserAvatar avatar={p.avatar} frame={p.moldura} className="mx-auto h-20 w-20 rounded-xl text-5xl" />
            <div>
              <p className="font-display text-2xl font-semibold">@{p.username}</p>
              {!p.privado && p.nivel != null && (
                <p className="text-accent">{t("level.short", { level: num(p.nivel) })} · {titleFor(p.nivel, p.titulo)}</p>
              )}
              {p.privado && <p className="text-sm text-muted-foreground">{t("social.privateProfile")}</p>}
            </div>
            {stats.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {stats.map((s) => (
                  <div key={s.k} className="rounded-lg bg-surface p-3">
                    <p aria-hidden>{s.icon}</p>
                    <p className="font-display text-xl font-semibold">{s.v}</p>
                    <p className="text-[11px] text-muted-foreground">{t(s.k)}</p>
                  </div>
                ))}
              </div>
            )}
            {!!p.badges?.length && (
              <div>
                <p className="mb-2 text-xs uppercase tracking-normal text-muted-foreground">{t("social.badges")}</p>
                <p className="flex flex-wrap justify-center gap-1 text-2xl">
                  {p.badges.filter((b) => isAchievementVisible(b.id)).map((b) => <span key={b.id} title={t(`achievements.items.${b.id}.name`)}>{b.icon}</span>)}
                </p>
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="neon" size="sm" disabled={invite.isPending}
                onClick={() => invite.mutate({ _user: p.id }, { onSuccess: () => toast.success(t("social.partner.invited")), onError: err })}>
                🤝 {t("social.partner.invite")}
              </Button>
              <Button variant="outline" size="sm"
                onClick={() => window.confirm(t("social.friends.confirmRemove")) && remove.mutate({ _user: p.id }, { onSuccess: onClose, onError: err })}>
                {t("social.friends.remove")}
              </Button>
              <Button variant="ghost" size="sm" className="text-destructive"
                onClick={() => window.confirm(t("social.friends.confirmBlock")) && block.mutate({ _user: p.id }, { onSuccess: onClose, onError: err })}>
                {t("social.friends.block")}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function FriendRow({ f, onOpen }: { f: SocialCard; onOpen: () => void }) {
  const { num } = useFormat();
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-surface-raised">
        <UserAvatar avatar={f.avatar} frame={f.moldura} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">@{f.username}</span>
          <LevelLine card={f} />
        </span>
        {!f.privado && <span className="font-display font-semibold">🔥 {num(f.streak ?? 0)}</span>}
      </button>
    </li>
  );
}

export function FriendsTab() {
  const { t } = useTranslation();
  const { data, isLoading } = useFriends();
  const respond = useSocialAction<{ _id: string; _accept: boolean }>("respond_friend_request");
  const cancel = useSocialAction<{ _id: string }>("cancel_friend_request");
  const [open, setOpen] = useState<string | null>(null);
  const err = useErr();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <InviteBox />
        <SearchBox sentToday={data?.sent_today ?? 0} />
        {!!data?.incoming.length && (
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold">{t("social.friends.incoming")}</h2>
            <ul className="space-y-2">
              {data.incoming.map((r) => (
                <li key={r.id} className="flex items-center gap-3 rounded-lg border border-primary/40 bg-card p-3">
                  <UserAvatar avatar={r.user.avatar} frame={r.user.moldura} />
                  <span className="flex-1 truncate font-semibold">@{r.user.username}</span>
                  <Button size="sm" variant="neon" onClick={() => respond.mutate({ _id: r.id, _accept: true }, { onError: err })}>{t("social.friends.accept")}</Button>
                  <Button size="sm" variant="ghost" onClick={() => respond.mutate({ _id: r.id, _accept: false }, { onError: err })}>{t("social.friends.decline")}</Button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {!!data?.outgoing.length && (
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold">{t("social.friends.outgoing")}</h2>
            <ul className="space-y-2">
              {data.outgoing.map((r) => (
                <li key={r.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
                  <UserAvatar avatar={r.user.avatar} frame={r.user.moldura} />
                  <span className="flex-1 truncate font-semibold">@{r.user.username}</span>
                  <Button size="sm" variant="outline" onClick={() => cancel.mutate({ _id: r.id }, { onError: err })}>{t("social.friends.cancel")}</Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold">{t("social.friends.list", { count: data?.friends.length ?? 0 })}</h2>
        {isLoading ? (
          <div className="h-32 animate-pulse rounded-lg bg-card" />
        ) : data?.friends.length ? (
          <ul className="space-y-2">{data.friends.map((f) => <FriendRow key={f.id} f={f} onOpen={() => setOpen(f.id)} />)}</ul>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <p className="text-4xl" aria-hidden>🛡️</p>
            <p className="mt-2 font-semibold">{t("social.friends.emptyTitle")}</p>
            <p className="text-sm text-muted-foreground">{t("social.friends.emptyBody")}</p>
          </div>
        )}
      </section>
      <FriendDialog id={open} onClose={() => setOpen(null)} />
    </div>
  );
}
