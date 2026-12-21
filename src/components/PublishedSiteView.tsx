import React, { useEffect, useRef, useState } from 'react';
import { isTaskPreview } from '../lib/taskStorage';
import { upgradeTaskRuntime } from '../lib/taskBoard';
import { useTaskStorageBridge } from '../lib/useTaskStorageBridge';
import { ExternalLink, PauseCircle, Sparkles } from 'lucide-react';
import { getProjectBySlug, listVersions } from '../lib/db';
import { decodePublishedSnapshot } from '../lib/sandboxBridge';

interface Props {
  slug: string;
  querySnapshot?: string | null;
  onBackToStudio: () => void;
}

export const PublishedSiteView: React.FC<Props> = ({
  slug,
  querySnapshot,
  onBackToStudio,
}) => {
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'live' | 'paused' | 'not_found'>('not_found');
  const [siteName, setSiteName] = useState('');
  const [showBadge, setShowBadge] = useState(true);
  const [htmlCode, setHtmlCode] = useState('');
  const frame = useRef<HTMLIFrameElement>(null);
  useTaskStorageBridge(frame, status === 'live' && isTaskPreview(htmlCode) ? `published:${slug}` : null);

  useEffect(() => {
    let cancelled = false;
    async function loadSite() {
      setLoading(true);
      // 1. Prefer IndexedDB live state when available in current browser (supports instant Pause/Unpublish/Update!)
      const proj = await getProjectBySlug(slug);
      if (proj && proj.publish.status !== 'unpublished') {
        if (proj.publish.status === 'paused') {
          if (!cancelled) {
            setSiteName(proj.name);
            setStatus('paused');
            setLoading(false);
          }
          return;
        }
        const vers = await listVersions(proj.id);
        const pubVer =
          vers.find((v) => v.id === proj.publish.publishedVersionId) ||
          vers.find((v) => v.id === proj.activeVersionId) ||
          vers[vers.length - 1];
        if (pubVer && !cancelled) {
          setSiteName(proj.name);
          setShowBadge(proj.publish.showBadge);
          setHtmlCode(pubVer.code);
          setStatus('live');
          setLoading(false);
          return;
        }
      }

      // 2. Portable cross-device URL snapshot fallback (?s=...)
      if (querySnapshot) {
        const decoded = await decodePublishedSnapshot(querySnapshot);
        if (decoded && !cancelled) {
          setSiteName(decoded.name);
          setShowBadge(decoded.showBadge);
          setHtmlCode(decoded.code);
          setStatus('live');
          setLoading(false);
          return;
        }
      }

      if (!cancelled) {
        setStatus('not_found');
        setLoading(false);
      }
    }
    loadSite();
    return () => {
      cancelled = true;
    };
  }, [slug, querySnapshot]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-200 flex items-center justify-center text-sm">
        正在加载已发布应用…
      </div>
    );
  }

  if (status === 'paused') {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-amber-500/30 bg-zinc-900 p-8 text-center space-y-4">
          <PauseCircle className="w-12 h-12 text-amber-400 mx-auto" />
          <h1 className="text-xl font-bold">站点暂时停用维护中 (Paused)</h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            应用「{siteName}」已被创建者在 Publish 面板中设为暂停状态，恢复为 Live 后即可正常访问。
          </p>
          <button
            onClick={onBackToStudio}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold"
          >
            返回 Atoms Studio 工作台
          </button>
        </div>
      </div>
    );
  }

  if (status === 'not_found') {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-zinc-800 bg-zinc-900 p-8 text-center space-y-4">
          <h1 className="text-xl font-bold">未找到已发布的站点 (/site/{slug})</h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            该站点可能已取消发布（Unpublished）或地址拼写有误。
          </p>
          <button
            onClick={onBackToStudio}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
          >
            前往 Atoms Studio 创建应用
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen relative overflow-hidden bg-white">
      <iframe
        title={siteName || slug}
        ref={frame}
        srcDoc={upgradeTaskRuntime(htmlCode)}
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
        className="w-full h-full border-0"
      />
      {showBadge && (
        <button
          onClick={onBackToStudio}
          className="fixed bottom-3.5 right-3.5 z-50 px-3 py-1.5 rounded-full bg-zinc-950/90 hover:bg-zinc-900 text-white border border-white/15 shadow-xl text-[11px] font-semibold flex items-center gap-1.5 backdrop-blur-md transition"
        >
          <Sparkles className="w-3 h-3 text-emerald-400" />
          <span>Built with Atoms Studio™</span>
          <ExternalLink className="w-3 h-3 opacity-60" />
        </button>
      )}
    </div>
  );
};
