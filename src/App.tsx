import React, { useCallback, useEffect, useState } from 'react';
import {
  AtomsProject,
  BuildMode,
  CreationToolsConfig,
  ModelSettings,
} from './types/atoms';
import {
  deleteProject,
  getModelSettings,
  getProject,
  listProjects,
  saveModelSettings,
  saveProject,
} from './lib/db';
import { HomeView } from './components/HomeView';
import { WorkspaceView } from './components/WorkspaceView';
import { PublishedSiteView } from './components/PublishedSiteView';
import { ModelSettingsModal } from './components/ModelSettingsModal';

interface RouteState {
  view: 'home' | 'workspace' | 'site';
  id?: string;
  slug?: string;
  snapshot?: string | null;
  fullscreen?: boolean;
}

function parseHashRoute(): RouteState {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const params = new URLSearchParams(queryPart || '');

  if (pathPart.startsWith('/project/')) {
    const id = pathPart.replace('/project/', '').trim();
    if (id) return { view: 'workspace', id, fullscreen: params.get('view') === 'preview' };
  }
  if (pathPart.startsWith('/site/')) {
    const slug = pathPart.replace('/site/', '').trim();
    if (slug) return { view: 'site', slug, snapshot: params.get('s') };
  }
  return { view: 'home' };
}

function makeSlug(prompt: string): string {
  const ascii = prompt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 18);
  const suffix = Math.random().toString(36).slice(2, 7);
  const base = ascii.length >= 4 ? ascii : 'atoms-app';
  return `${base}-${suffix}`;
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<RouteState>(parseHashRoute);
  const [projects, setProjects] = useState<AtomsProject[]>([]);
  const [activeProject, setActiveProject] = useState<AtomsProject | null>(null);
  const [pendingInitialPrompt, setPendingInitialPrompt] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(true);
  const [modelSettings, setModelSettings] = useState<ModelSettings>({
    provider: 'auto',
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const refreshProjects = useCallback(async () => {
    const [list, ms] = await Promise.all([listProjects(), getModelSettings()]);
    setProjects(list);
    setModelSettings(ms);
  }, []);

  useEffect(() => {
    refreshProjects();
  }, [refreshProjects]);

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (route.view === 'workspace' && route.id) {
      getProject(route.id).then((p) => {
        if (p) setActiveProject(p);
        else window.location.hash = '#/';
      });
    } else {
      setActiveProject(null);
    }
  }, [route]);

  const handleCreateProject = async (params: {
    prompt: string;
    mode: BuildMode;
    tools: CreationToolsConfig;
  }) => {
    const now = Date.now();
    const id = `proj-${now.toString(36)}`;
    const title = params.prompt.slice(0, 26) + (params.prompt.length > 26 ? '…' : '');
    const newProj: AtomsProject = {
      id,
      name: title,
      description: params.prompt,
      mode: params.mode,
      tools: params.tools,
      activeVersionId: null,
      publish: {
        status: 'unpublished',
        slug: makeSlug(params.prompt),
        publishedVersionId: null,
        showBadge: true,
        publishedAt: null,
      },
      createdAt: now,
      updatedAt: now,
    };
    await saveProject(newProj);
    setProjects((prev) => [newProj, ...prev]);
    setPendingInitialPrompt(params.prompt);
    setActiveProject(newProj);
    window.location.hash = `#/project/${id}`;
  };

  const handleDeleteProject = async (id: string) => {
    await deleteProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSaveSettings = async (next: ModelSettings) => {
    await saveModelSettings(next);
    setModelSettings(next);
  };

  if (route.view === 'site' && route.slug) {
    return (
      <PublishedSiteView
        slug={route.slug}
        querySnapshot={route.snapshot}
        onBackToStudio={() => {
          window.location.hash = '#/';
        }}
      />
    );
  }

  return (
    <>
      {route.view === 'workspace' && activeProject ? (
        <WorkspaceView
          key={activeProject.id}
          project={activeProject}
          initialPrompt={route.fullscreen ? null : pendingInitialPrompt}
          fullscreen={route.fullscreen}
          isDark={isDark}
          modelSettings={modelSettings}
          onToggleTheme={() => setIsDark(!isDark)}
          onOpenModelSettings={() => setSettingsOpen(true)}
          onBackHome={() => {
            setPendingInitialPrompt(null);
            refreshProjects();
            window.location.hash = '#/';
          }}
          onProjectUpdated={(updated) => {
            setActiveProject(updated);
            setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          }}
        />
      ) : (
        <HomeView
          projects={projects}
          isDark={isDark}
          modelSettings={modelSettings}
          onToggleTheme={() => setIsDark(!isDark)}
          onOpenModelSettings={() => setSettingsOpen(true)}
          onCreateProject={handleCreateProject}
          onOpenProject={(id) => {
            setPendingInitialPrompt(null);
            window.location.hash = `#/project/${id}`;
          }}
          onDeleteProject={handleDeleteProject}
        />
      )}

      <ModelSettingsModal
        open={settingsOpen}
        settings={modelSettings}
        isDark={isDark}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
        onDataImported={refreshProjects}
      />
    </>
  );
};

export default App;
