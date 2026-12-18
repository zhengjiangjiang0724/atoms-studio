import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  PauseCircle,
  PlayCircle,
  PowerOff,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AppVersion, AtomsProject, SecurityScanReport } from '../types/atoms';
import {
  encodePublishedSnapshot,
  runSecurityScan,
  sanitizeSecurityIssues,
} from '../lib/sandboxBridge';
import { listProjects } from '../lib/db';

interface Props {
  open: boolean;
  project: AtomsProject;
  activeVersion: AppVersion | null;
  versions: AppVersion[];
  isDark: boolean;
  onClose: () => void;
  onUpdateProject: (updated: AtomsProject) => Promise<void>;
  onCreateSanitizedVersion: (sanitizedHtml: string) => Promise<AppVersion>;
}

export const PublishModal: React.FC<Props> = ({
  open,
  project,
  activeVersion,
  versions,
  isDark,
  onClose,
  onUpdateProject,
  onCreateSanitizedVersion,
}) => {
  const [slug, setSlug] = useState(project.publish.slug);
  const [showBadge, setShowBadge] = useState(project.publish.showBadge);
  const [slugError, setSlugError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanReport, setScanReport] = useState<SecurityScanReport | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  const publishedVer = versions.find((v) => v.id === project.publish.publishedVersionId) || null;
  const hasUnpublishedDraft =
    project.publish.status === 'live' &&
    activeVersion &&
    project.publish.publishedVersionId !== activeVersion.id;

  useEffect(() => {
    if (!open || !activeVersion) return;
    setSlug(project.publish.slug);
    setShowBadge(project.publish.showBadge);
    setSlugError('');
    setScanning(true);
    const t = setTimeout(() => {
      setScanReport(runSecurityScan(activeVersion.code));
      setScanning(false);
    }, 450);
    return () => clearTimeout(t);
  }, [open, activeVersion, project.publish.slug, project.publish.showBadge]);

  useEffect(() => {
    let cancelled = false;
    async function buildUrl() {
      const targetVer = publishedVer || activeVersion;
      const base = `${window.location.origin}${window.location.pathname}#/site/${slug}`;
      if (!targetVer) {
        if (!cancelled) setShareUrl(base);
        return;
      }
      // If payload fits comfortably in URL hash (~18KB), append portable cross-device snapshot
      const encoded = await encodePublishedSnapshot({
        name: project.name,
        slug,
        showBadge,
        code: targetVer.code,
      });
      if (!cancelled) {
        if (encoded && encoded.length < 24000) {
          setShareUrl(`${base}?s=${encoded}`);
        } else {
          setShareUrl(base);
        }
      }
    }
    if (open) buildUrl();
    return () => {
      cancelled = true;
    };
  }, [open, slug, showBadge, publishedVer, activeVersion, project.name]);

  if (!open) return null;

  const validateSlug = async (candidate: string): Promise<boolean> => {
    if (!/^[a-z0-9-]{6,30}$/.test(candidate)) {
      setSlugError('站点标识需为 6–30 位小写字母、数字或连字符 (-)');
      return false;
    }
    const all = await listProjects();
    const conflict = all.find((p) => p.id !== project.id && p.publish.slug === candidate);
    if (conflict) {
      setSlugError(`标识 "${candidate}" 已被项目「${conflict.name}」占用`);
      return false;
    }
    setSlugError('');
    return true;
  };

  const handleResolveSecurity = async () => {
    if (!activeVersion) return;
    setScanning(true);
    const cleaned = sanitizeSecurityIssues(activeVersion.code);
    const newVer = await onCreateSanitizedVersion(cleaned);
    setScanReport(runSecurityScan(newVer.code));
    setScanning(false);
  };

  const handlePublishOrUpdate = async () => {
    if (!activeVersion) return;
    if (!(await validateSlug(slug))) return;
    setPublishing(true);
    await new Promise((r) => setTimeout(r, 380));
    await onUpdateProject({
      ...project,
      publish: {
        status: 'live',
        slug,
        showBadge,
        publishedVersionId: activeVersion.id,
        publishedAt: Date.now(),
      },
    });
    setPublishing(false);
  };

  const handleStatusChange = async (nextStatus: 'live' | 'paused' | 'unpublished') => {
    await onUpdateProject({
      ...project,
      publish: {
        ...project.publish,
        slug,
        showBadge,
        status: nextStatus,
        publishedVersionId:
          nextStatus === 'unpublished'
            ? null
            : project.publish.publishedVersionId || activeVersion?.id || null,
      },
    });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-5 ${
          isDark
            ? 'bg-zinc-900 border-zinc-800 text-zinc-100'
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Publish 发布并管理公开站点</h3>
              <p className="text-xs opacity-60">
                草稿编辑与线上站点严格隔离，支持安全扫描与跨设备独立链接访问
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-zinc-500/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Site Slug Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold opacity-80 block">
            你的公开网站地址 (Site Slug)
          </label>
          <div
            className={`flex items-center rounded-xl border px-3 py-2 text-xs ${
              isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
            }`}
          >
            <span className="opacity-50 select-none shrink-0">#/site/</span>
            <input
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                setSlugError('');
              }}
              placeholder="my-awesome-app"
              className="flex-1 bg-transparent font-mono font-semibold focus:outline-none ml-0.5"
            />
          </div>
          {slugError && <p className="text-xs text-rose-400">{slugError}</p>}
        </div>

        {/* Live Public URL Box when Published */}
        {project.publish.status !== 'unpublished' && (
          <div
            className={`rounded-xl p-3.5 border space-y-2 ${
              project.publish.status === 'live'
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-amber-500/10 border-amber-500/30'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold flex items-center gap-1.5">
                {project.publish.status === 'live' ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Your app is live!（线上版本：v{publishedVer?.versionNumber || activeVersion?.versionNumber}）
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-3.5 h-3.5 text-amber-400" />
                    站点当前已暂停访问 (Paused)
                  </>
                )}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleCopy}
                  className="px-2.5 py-1 rounded-lg bg-zinc-900/80 text-white text-[11px] font-medium flex items-center gap-1 hover:bg-zinc-800"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copied ? '已复制' : '复制链接'}
                </button>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1"
                >
                  打开站点 <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
            {hasUnpublishedDraft && (
              <div className="text-[11px] text-amber-300 flex items-center gap-1.5 pt-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  编辑器已有新草稿 <strong>v{activeVersion?.versionNumber}</strong>，线上仍为{' '}
                  <strong>v{publishedVer?.versionNumber}</strong>。点击下方「Update 更新线上版本」即可同步。
                </span>
              </div>
            )}
          </div>
        )}

        {/* Settings: Atoms Badge */}
        <div
          className={`rounded-xl p-3.5 border flex items-center justify-between ${
            isDark ? 'bg-zinc-950/60 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
          }`}
        >
          <div>
            <div className="text-xs font-semibold">显示 Built with Atoms™ 悬浮角标</div>
            <div className="text-[11px] opacity-60">控制独立公开站点右下角是否展示平台徽章</div>
          </div>
          <button
            type="button"
            onClick={() => setShowBadge(!showBadge)}
            className={`w-10 h-5.5 rounded-full transition p-0.5 ${
              showBadge ? 'bg-emerald-600' : 'bg-zinc-600'
            }`}
          >
            <div
              className={`w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                showBadge ? 'translate-x-4.5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Security Scan */}
        <div
          className={`rounded-xl p-3.5 border space-y-2.5 ${
            isDark ? 'bg-zinc-950/60 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold flex items-center gap-1.5">
              {scanning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
                  Security scan in progress…
                </>
              ) : scanReport?.status === 'warning' ? (
                <>
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  发现 {scanReport.issues.length} 项潜在安全提醒
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Security checked · 未检出硬编码密钥泄露
                </>
              )}
            </span>
            {scanReport?.status === 'warning' && (
              <button
                onClick={handleResolveSecurity}
                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[11px] font-bold"
              >
                Resolve All 一键脱敏
              </button>
            )}
          </div>
          {scanReport?.issues.map((iss) => (
            <div
              key={iss.id}
              className="text-[11px] p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-between"
            >
              <span>{iss.label}</span>
              <code className="font-mono opacity-75">{iss.snippet}</code>
            </div>
          ))}
        </div>

        {/* App Status Switcher (Live / Paused / Unpublished) */}
        {project.publish.status !== 'unpublished' && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold opacity-75 block">App Status 站点运行状态</label>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleStatusChange('live')}
                className={`py-2 px-3 rounded-xl border font-semibold flex items-center justify-center gap-1.5 ${
                  project.publish.status === 'live'
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                    : 'border-current/10 opacity-70 hover:opacity-100'
                }`}
              >
                <PlayCircle className="w-3.5 h-3.5" /> Live 运行中
              </button>
              <button
                type="button"
                onClick={() => handleStatusChange('paused')}
                className={`py-2 px-3 rounded-xl border font-semibold flex items-center justify-center gap-1.5 ${
                  project.publish.status === 'paused'
                    ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                    : 'border-current/10 opacity-70 hover:opacity-100'
                }`}
              >
                <PauseCircle className="w-3.5 h-3.5" /> Paused 暂停
              </button>
              <button
                type="button"
                onClick={() => handleStatusChange('unpublished')}
                className="py-2 px-3 rounded-xl border border-current/10 opacity-70 hover:opacity-100 hover:text-rose-400 font-semibold flex items-center justify-center gap-1.5"
              >
                <PowerOff className="w-3.5 h-3.5" /> Unpublish 下线
              </button>
            </div>
          </div>
        )}

        {/* Primary Publish / Update Action */}
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium opacity-70 hover:opacity-100"
          >
            关闭
          </button>
          <button
            type="button"
            disabled={publishing || scanning || !activeVersion}
            onClick={handlePublishOrUpdate}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 transition"
          >
            {publishing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {project.publish.status === 'live' ? 'Updating…' : 'Publishing…'}
              </>
            ) : project.publish.status === 'live' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                {hasUnpublishedDraft
                  ? `Update 更新线上至 v${activeVersion?.versionNumber}`
                  : '保存发布设置'}
              </>
            ) : (
              <>
                <Globe className="w-3.5 h-3.5" />
                Publish 立即发布上线
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
