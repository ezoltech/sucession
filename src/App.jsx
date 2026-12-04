import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import Formation from "./components/Formation";
import Panel from "./components/Panel";
import Rail from "./components/Rail";
import { buildFormation, randomHighlight } from "./lib/formation";
import { localizedNodeData, ringName, uiText } from "./lib/language";
import layers from "./data/layers.json";
import circles from "./data/circles.json";
import cross from "./data/cross.json";
import site from "./data/site.json";

const MOBILE = "(max-width: 767px)";
const COLLAPSED_W = 44; // matches --collapsed-w in index.css
const THEME_KEY = "succession-theme";

// dark is the default; the last choice is remembered
const readTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light") return "light";
    return "dark";
  } catch {
    return "dark";
  }
};

function StarIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="github-icon"
    >
      <path
        d="M8 1.4l2.02 4.1 4.53.66-3.28 3.2.77 4.51L8 11.74l-4.04 2.13.77-4.51-3.28-3.2 4.53-.66L8 1.4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="theme-icon"
    >
      <circle
        cx="8"
        cy="8"
        r="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.4 1.4M11.55 11.55l1.4 1.4M3.05 12.95l1.4-1.4M11.55 4.45l1.4-1.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="theme-icon"
    >
      <path
        d="M13.4 9.6A5.6 5.6 0 0 1 6.4 2.6a5.6 5.6 0 1 0 7 7Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function useStage(railRef, panelRef, collapsed, immersive, folded) {
  const [stage, setStage] = useState(() => ({
    x: 0,
    y: 0,
    w: window.innerWidth,
    h: window.innerHeight,
  }));

  const measure = useCallback(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const panel = panelRef.current;
    let next;
    if (immersive || folded) {
      // full screen mode or folded sidebar: the sidebar is out of the way, the formation gets the whole window
      next = { x: 0, y: 0, w: vw, h: vh };
    } else if (window.matchMedia(MOBILE).matches) {
      const head = panel?.querySelector(".panel-head")?.offsetHeight ?? 48;
      const sheet = collapsed ? head : (panel?.offsetHeight ?? vh * 0.45);
      next = { x: 0, y: 0, w: vw, h: Math.max(160, vh - sheet) };
    } else {
      const left =
        (railRef.current?.offsetWidth ?? 0) +
        (collapsed ? COLLAPSED_W : (panel?.offsetWidth ?? 0));
      next = { x: left, y: 0, w: Math.max(200, vw - left), h: vh };
    }
    setStage((s) =>
      s.x === next.x && s.y === next.y && s.w === next.w && s.h === next.h
        ? s
        : next,
    );
  }, [railRef, panelRef, collapsed, immersive, folded]);

  useLayoutEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    const ro = new ResizeObserver(measure);
    if (panelRef.current) ro.observe(panelRef.current);
    if (railRef.current) ro.observe(railRef.current);
    return () => {
      window.removeEventListener("resize", measure);
      ro.disconnect();
    };
  }, [measure, panelRef, railRef]);

  return stage;
}

export default function App() {
  const formation = useMemo(() => buildFormation(layers, circles, cross), []);
  const order = formation.nodes;
  const rings = formation.rings;
  const [selectedId, setSelectedId] = useState(null);
  const [selectedLayer, setSelectedLayer] = useState(null); // key of the layer ("2", "t:2" …) whose string is lit
  const [layerColor, setLayerColor] = useState(null); // random highlight colour, only set while a layer is selected
  const [hoveredId, setHoveredId] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [folded, setFolded] = useState(false); // whole sidebar (rail + panel) folded away, only the round arrow left
  const [theme, setTheme] = useState(readTheme); // "light" | "dark"
  const [appLang, setAppLang] = useState(() => {
    try {
      const saved = localStorage.getItem("succession-language");
      return ["geez", "amharic", "english"].includes(saved) ? saved : "amharic";
    } catch {
      return "amharic";
    }
  });
  const centerLang = appLang;
  const [introKey, setIntroKey] = useState(0);
  const [loadProgress, setLoadProgress] = useState(0); // 0 → 1
  const [loadDone, setLoadDone] = useState(false);
  const railRef = useRef(null);
  const panelRef = useRef(null);
  const stage = useStage(railRef, panelRef, collapsed, immersive, folded);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* private mode: the choice just isn't remembered */
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem("succession-language", appLang);
    } catch {
      /* private mode: the choice just isn't remembered */
    }
  }, [appLang]);

  const selected = order.find((n) => n.id === selectedId) || null;
  const layer =
    !selected && selectedLayer
      ? formation.ringByKey.get(selectedLayer) || null
      : null;
  const pos = selected ? order.indexOf(selected) : -1;
  const prev = order[(pos <= 0 ? order.length : pos) - 1];
  const next = order[(pos + 1) % order.length];
  const ringName = selected?.ring
    ? formation.ringByKey.get(selected.ring).name
    : "";
  const group = formation.groupById.get(
    selected ? selected.group : (layer?.group ?? "c"),
  );
  const layerPos = layer ? rings.indexOf(layer) : -1;
  const prevLayer = layer
    ? rings[(layerPos - 1 + rings.length) % rings.length]
    : null;
  const nextLayer = layer ? rings[(layerPos + 1) % rings.length] : null;

  // picking a circle clears any lit layer; picking a layer clears the circle and rolls a new colour
  const select = useCallback((id) => {
    setSelectedLayer(null);
    setLayerColor(null);
    setSelectedId(id);
  }, []);
  const selectLayer = useCallback(
    (n) => {
      setSelectedId(null);
      setSelectedLayer(n);
      setLayerColor((c) => randomHighlight(c, theme === "dark"));
    },
    [theme],
  );
  const overview = useCallback(() => {
    setSelectedId(null);
    setSelectedLayer(null);
    setLayerColor(null);
  }, []);

  // Light / dark switch. A lit layer string gets a colour from the matching palette; browsers that
  // support view transitions cross-fade between the two looks.
  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    const swap = () => {
      setTheme(next);
      setLayerColor((c) => (c ? randomHighlight(c, next === "dark") : c));
    };
    const calm = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (document.startViewTransition && !calm)
      document.startViewTransition(() => flushSync(swap));
    else swap();
  }, [theme]);

  // Full screen: the sidebar disappears completely and the browser goes full screen too
  const toggleFullscreen = useCallback(() => {
    const on = !immersive;
    setImmersive(on);
    if (on) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement)
      document.exitFullscreen?.().catch(() => {});
  }, [immersive]);

  // leaving browser full screen (Esc, F11 …) also leaves full screen mode
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setImmersive(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // typing in the search box must not move the formation
      if (
        e.target?.closest?.("input, textarea, select, [contenteditable='true']")
      )
        return;
      const forward = e.key === "ArrowRight" || e.key === "ArrowDown";
      const backward = e.key === "ArrowLeft" || e.key === "ArrowUp";
      if (forward || backward) {
        e.preventDefault();
        if (layer) selectLayer((forward ? nextLayer : prevLayer).key);
        else setSelectedId((forward ? next : prev).id);
      } else if (e.key === "Escape") {
        if (immersive) toggleFullscreen();
        else overview();
      } else if ((e.key === "s" || e.key === "S") && !immersive) {
        setFolded((f) => !f);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    next,
    prev,
    layer,
    nextLayer,
    prevLayer,
    immersive,
    selectLayer,
    toggleFullscreen,
    overview,
  ]);

  useEffect(() => {
    const title = selected
      ? localizedNodeData(selected.data, appLang, selected).title
      : layer
        ? ringName(layer.name, appLang, layer.nameEnglish)
        : site.collectionTitle;
    document.title = `${title} · ${site.brand}`;
  }, [selected, layer, appLang]);

  // ───── Image preload: fills the loading bar as images resolve ─────
  useEffect(() => {
    const images = formation.nodes
      .filter((n) => n.data.image)
      .map((n) => n.data.image);
    if (!images.length) {
      setLoadProgress(1);
      setLoadDone(true);
      return;
    }
    let loaded = 0;
    const total = images.length;
    const tick = () => {
      loaded++;
      setLoadProgress(loaded / total);
      if (loaded >= total) setTimeout(() => setLoadDone(true), 400);
    };
    images.forEach((src) => {
      const img = new Image();
      img.onload = tick;
      img.onerror = tick;
      img.src = src;
    });
  }, [formation]);

  return (
    <div
      className={`app${hoveredId ? " is-hovering" : ""}${immersive ? " is-immersive" : ""}${folded ? " is-folded" : ""}`}
    >
      <Formation
        key={introKey}
        formation={formation}
        stage={stage}
        appLang={appLang}
        selectedId={selectedId}
        hoveredId={hoveredId}
        activeLayer={layer ? layer.key : null}
        activeColor={layer ? layerColor : null}
        onHover={setHoveredId}
        onSelect={select}
        onSelectLayer={selectLayer}
        onBackground={overview}
      />

      <div ref={railRef} className="rail-slot">
        <Rail
          brand={site.brand}
          formation={formation}
          appLang={appLang}
          selected={selected}
          selectedLayer={layer ? layer.key : null}
          activeGroup={group.id}
          onSelect={select}
          onOverview={overview}
          onReplay={() => {
            overview();
            setIntroKey((k) => k + 1);
          }}
          onFullscreen={toggleFullscreen}
        />
      </div>

      <div
        ref={panelRef}
        className={`panel-slot${collapsed ? " is-collapsed" : ""}`}
      >
        <Panel
          site={site}
          formation={formation}
          appLang={appLang}
          selected={selected}
          layer={layer}
          layerColor={layer ? layerColor : null}
          ringName={ringName}
          group={group}
          prev={prev}
          next={next}
          prevLayer={prevLayer}
          nextLayer={nextLayer}
          collapsed={collapsed}
          centerLang={centerLang}
          onToggleLang={setAppLang}
          onToggle={() => setCollapsed((c) => !c)}
          onSelect={select}
          onSelectLayer={selectLayer}
          onOverview={overview}
        />

        {/* Big round arrow: folds the whole sidebar (rail + panel) away so the full map shows; click again to bring it back */}
        <button
          type="button"
          className="fold-btn"
          onClick={() => setFolded((f) => !f)}
          aria-label={folded ? "Unfold sidebar" : "Fold sidebar"}
          aria-expanded={!folded}
          title={folded ? "Unfold sidebar (S)" : "Fold sidebar (S)"}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            aria-hidden="true"
            className="fold-chev"
          >
            <path
              d="M16 10H4.5M9.5 4.5 4 10l5.5 5.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="chrome-actions">
        <a
          href="https://github.com/ezoltech/sucession/"
          target="_blank"
          rel="noopener noreferrer"
          className="github-btn"
          aria-label="Star this project on GitHub"
          title="Star this project on GitHub"
        >
          <StarIcon />
          <span>{uiText(appLang, "star")}</span>
        </a>

        <button
          type="button"
          className="theme-btn"
          onClick={toggleTheme}
          aria-label={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
          title={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          <span>{theme === "dark" ? uiText(appLang, "light") : uiText(appLang, "dark")}</span>
        </button>

        <button
          type="button"
          className="fs-btn"
          onClick={toggleFullscreen}
          aria-label={immersive ? "Exit full screen" : "Enter full screen"}
          aria-pressed={immersive}
        >
          {immersive ? (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path
                d="M5 1v4H1M15 5h-4V1M11 15v-4h4M1 11h4v4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path
                d="M1 5V1h4M11 1h4v4M15 11v4h-4M5 15H1v-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
            </svg>
          )}
        </button>
      </div>

      <p className="hint" aria-hidden="true">
        {appLang === "english"
          ? immersive
            ? selected || layer
              ? "← → to move · esc to exit full screen"
              : "hover to read · click to enter · esc to exit full screen"
            : layer
              ? "← → to change group · esc to return"
              : selected
                ? "← → to move · esc to return"
                : "hover to read · click to enter"
          : immersive
          ? selected || layer
            ? "← → to move · esc to exit full screen"
            : "hover to read · click to enter · esc to exit full screen"
          : layer
            ? "← → to change group · esc to return"
            : selected
              ? "← → to move · esc to return"
              : "hover to read · click to enter"}
      </p>

      {/* Loading bar: thin bar across the centre of the screen, matches theme */}
      {!loadDone && (
        <div className="load-overlay">
          <div className="load-bar-track">
            <div
              className="load-bar-fill"
              style={{ transform: `scaleX(${loadProgress})` }}
            />
          </div>
          <span className="load-pct">{Math.round(loadProgress * 100)}%</span>
        </div>
      )}
    </div>
  );
}
