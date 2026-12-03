import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@/lib/router";
import { Bell, BellOff, CheckCheck, ClipboardCheck, ClipboardList, BookOpen } from "lucide-react";
import { PageHeader, SkeletonList, ErrorState, EmptyState, SyncNote, DemoTag } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Segmented } from "../../components/ui/forms";
import { useDemo, useViewState } from "../../lib/demo";
import { dispatchNotificationsChanged } from "../../lib/notification-events";
import { notifications as demoNotifications, type Notification } from "../../lib/fixtures";
import { DEMO_NOW, sameDay, shortDate, time } from "../../lib/format";
import { useRetry } from "../../components/more/useRetry";

const PAGE_SIZE = 20;
const kindIcon = { tugas: ClipboardList, kelas: BookOpen, absensi: ClipboardCheck };
type InboxItem = Omit<Notification, "at"> & { at: Date };
type InboxPage = { items: InboxItem[]; total: number };
type InboxEnvelope = {
  data: Array<{ id: string; kind: Notification["kind"]; title: string; body: string; href: string | null; createdAt: string; read: boolean }>;
  meta: { pagination: { total: number } };
};

function safeAppHref(value: unknown): string | null {
  if (typeof value !== "string" || value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const target = new URL(value, window.location.origin);
    if (target.origin !== window.location.origin || (target.pathname !== "/app" && !target.pathname.startsWith("/app/"))) return null;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return null;
  }
}

async function fetchInboxPage(page: number, unreadOnly: boolean, signal: AbortSignal, limit = PAGE_SIZE): Promise<InboxPage> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (unreadOnly) query.set("unreadOnly", "true");
  const response = await fetch(`/api/v1/notifications?${query}`, {
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });
  if (!response.ok) throw new Error(response.status === 401 ? "Sesi Anda berakhir. Silakan masuk kembali." : "Notifikasi belum dapat dimuat.");
  const result = await response.json() as InboxEnvelope;
  if (!Array.isArray(result.data) || typeof result.meta?.pagination?.total !== "number") {
    throw new Error("Respons notifikasi tidak sesuai kontrak API.");
  }
  return {
    items: result.data.map((item) => ({
      id: item.id,
      kind: item.kind,
      title: item.title,
      body: item.body,
      href: safeAppHref(item.href) ?? "",
      at: new Date(item.createdAt),
      read: item.read,
    })),
    total: result.meta.pagination.total,
  };
}

export default function Notifications() {
  const viewOverride = useViewState();
  const retryDemo = useRetry();
  const { demoMode, markSynced, toast } = useDemo();
  const nav = useNavigate();
  const [tab, setTab] = useState<"semua" | "belum">("semua");
  const [page, setPage] = useState(1);
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [total, setTotal] = useState(0);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [loading, setLoading] = useState(!demoMode);
  const [error, setError] = useState<string | null>(null);
  const [mutating, setMutating] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [, rerender] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((value) => value + 1);
  }, []);

  useEffect(() => {
    if (demoMode) return;
    const controller = new AbortController();
    const unreadOnly = tab === "belum";
    const otherCount = unreadOnly
      ? fetchInboxPage(1, false, controller.signal, 1)
      : fetchInboxPage(1, true, controller.signal, 1);
    let redirectingToLastPage = false;

    Promise.all([fetchInboxPage(page, unreadOnly, controller.signal), otherCount])
      .then(([current, countPage]) => {
        if (controller.signal.aborted) return;
        if (page > 1 && current.items.length === 0 && current.total > 0) {
          redirectingToLastPage = true;
          setPage(Math.max(1, Math.ceil(current.total / PAGE_SIZE)));
          return;
        }
        setInbox(current.items);
        setTotal(unreadOnly ? countPage.total : current.total);
        setUnreadTotal(unreadOnly ? current.total : countPage.total);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Notifikasi belum dapat dimuat.");
      })
      .finally(() => { if (!controller.signal.aborted && !redirectingToLastPage) setLoading(false); });

    return () => controller.abort();
  }, [demoMode, page, tab, reloadKey]);

  const all = demoMode
    ? viewOverride === "empty" ? [] : [...demoNotifications].sort((a, b) => b.at.getTime() - a.at.getTime())
    : inbox;
  const unread = demoMode ? all.filter((notification) => !notification.read) : [];
  const rows = demoMode ? (tab === "belum" ? unread : all) : inbox;
  const unreadCount = demoMode ? unread.length : unreadTotal;
  const allCount = demoMode ? all.length : total;
  const today = rows.filter((notification) => sameDay(notification.at, demoMode ? DEMO_NOW : new Date()));
  const earlier = rows.filter((notification) => !sameDay(notification.at, demoMode ? DEMO_NOW : new Date()));
  const pageCount = Math.ceil((tab === "belum" ? unreadCount : allCount) / PAGE_SIZE);
  const displayState = demoMode
    ? viewOverride
    : loading ? "loading" : error ? "error" : "normal";

  const header = (
    <PageHeader
      title="Notifikasi"
      description={<>Pemberitahuan tugas, kelas dan absensi. {demoMode && <DemoTag />}</>}
      actions={(demoMode ? unread.length > 0 : unreadTotal > 0) ? (
        <Button
          variant="secondary"
          icon={<CheckCheck aria-hidden className="size-5" />}
          loading={!demoMode && mutating}
          onClick={async () => {
            if (demoMode) {
              all.forEach((notification) => { notification.read = true; });
              rerender((value) => value + 1);
              dispatchNotificationsChanged();
              toast("Semua notifikasi ditandai dibaca (demo).", "success");
              return;
            }
            setMutating(true);
            try {
              const response = await fetch("/api/v1/notifications/read-all", {
                method: "POST",
                credentials: "same-origin",
                cache: "no-store",
              });
              if (!response.ok) throw new Error("Status baca notifikasi belum dapat diperbarui.");
              dispatchNotificationsChanged();
              toast("Semua notifikasi ditandai dibaca.", "success");
              reload();
            } catch (cause) {
              toast(cause instanceof Error ? cause.message : "Status baca notifikasi belum dapat diperbarui.", "error");
            } finally {
              setMutating(false);
            }
          }}
        >
          Tandai semua dibaca
        </Button>
      ) : undefined}
    />
  );

  if (displayState === "loading") return <div className="mx-auto max-w-[760px]">{header}<SkeletonList rows={4} label="Memuat notifikasi" /></div>;
  if (displayState === "error") {
    const retry = () => {
      if (demoMode) retryDemo();
      else reload();
    };
    return <div className="mx-auto max-w-[760px]">{header}<ErrorState title={error ?? "Notifikasi belum dapat dimuat"} onRetry={retry} /></div>;
  }

  const open = async (notification: InboxItem) => {
    if (demoMode) {
      notification.read = true;
      rerender((value) => value + 1);
      dispatchNotificationsChanged();
      nav(notification.href);
      return;
    }
    setMutating(true);
    let shouldReload = true;
    try {
      if (!notification.read) {
        const response = await fetch(`/api/v1/notifications/${encodeURIComponent(notification.id)}`, {
          method: "PATCH",
          credentials: "same-origin",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ read: true }),
        });
        if (!response.ok) throw new Error("Status baca notifikasi belum dapat diperbarui.");
        dispatchNotificationsChanged();
      }
      if (notification.href) {
        shouldReload = false;
        nav(notification.href);
      }
    } catch (cause) {
      toast(cause instanceof Error ? cause.message : "Status baca notifikasi belum dapat diperbarui.", "error");
    } finally {
      setMutating(false);
      if (shouldReload) reload();
    }
  };

  const retry = () => { if (demoMode) retryDemo(); else reload(); };

  return (
    <div className="mx-auto max-w-[760px]">
      {header}
      <div className="mb-5 flex flex-col gap-3">
        <Segmented
          label="Tampilkan notifikasi"
          value={tab}
          onChange={(value) => { setLoading(!demoMode); setError(null); setTab(value); setPage(1); }}
          options={[{ value: "semua", label: "Semua", count: allCount }, { value: "belum", label: "Belum dibaca", count: unreadCount }]}
        />
        {demoMode && viewOverride === "stale" && <SyncNote stale onRefresh={() => { markSynced(); retry(); }} />}
      </div>

      {rows.length === 0 ? (
        tab === "belum" && allCount > 0
          ? <EmptyState icon={<CheckCheck />} title="Semua sudah dibaca" action={<Button variant="secondary" onClick={() => { setLoading(!demoMode); setError(null); setTab("semua"); setPage(1); }}>Lihat semua notifikasi</Button>}>Tidak ada notifikasi yang belum dibaca.</EmptyState>
          : <EmptyState icon={<BellOff />} title="Belum ada notifikasi">Pemberitahuan akan muncul di sini setelah ada aktivitas yang menghasilkan notifikasi.</EmptyState>
      ) : (
        <div className="flex flex-col gap-6">
          {([ ["Hari ini", today], ["Sebelumnya", earlier] ] as const).map(([label, list]) => list.length > 0 && (
            <section key={label} aria-labelledby={`notif-${label}`}>
              <h2 id={`notif-${label}`} className="mb-2 text-label font-bold text-muted">{label}</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
                {list.map((notification) => {
                  const Icon = kindIcon[notification.kind] ?? Bell;
                  return (
                    <li key={notification.id}>
                      <button type="button" disabled={mutating} onClick={() => void open(notification)} className={`flex w-full items-start gap-3 px-4 py-3.5 text-left outline-offset-[-3px] hover:bg-subtle disabled:cursor-wait ${notification.read ? "" : "bg-green-soft/40"}`}>
                        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-subtle text-primary"><Icon className="size-5" /></span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-label [overflow-wrap:anywhere] ${notification.read ? "font-semibold" : "font-bold"}`}>{notification.title}</span>
                          <span className="block text-label text-muted">{notification.body}</span>
                          <time dateTime={notification.at.toISOString()} className="mt-1 block text-caption text-muted tabular">{sameDay(notification.at, demoMode ? DEMO_NOW : new Date()) ? time(notification.at) : `${shortDate(notification.at)}, ${time(notification.at)}`}</time>
                        </span>
                        {!notification.read && (
                          <span className="mt-1 flex shrink-0 items-center gap-1.5 text-caption font-semibold text-primary">
                            <span aria-hidden className="size-2.5 rounded-full bg-primary" />
                            <span className="sr-only sm:not-sr-only">Belum dibaca</span>
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {!demoMode && pageCount > 1 && (
            <nav className="flex items-center justify-between gap-3" aria-label="Halaman notifikasi">
              <Button variant="secondary" disabled={page <= 1} onClick={() => { setLoading(true); setPage((value) => Math.max(1, value - 1)); }}>Sebelumnya</Button>
              <span className="text-label text-muted">Halaman {page} dari {pageCount}</span>
              <Button variant="secondary" disabled={page >= pageCount} onClick={() => { setLoading(true); setPage((value) => Math.min(pageCount, value + 1)); }}>Berikutnya</Button>
            </nav>
          )}
        </div>
      )}
      {demoMode && displayState === "stale" && <div className="mt-3"><Button variant="tertiary" onClick={retry}>Coba lagi</Button></div>}
    </div>
  );
}
