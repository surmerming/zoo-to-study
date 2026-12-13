import { useLayoutEffect, useState, useRef, useEffectEvent } from "react";
import { createRoot } from "react-dom/client";
import { mountMap } from "./map";
import { animals, photo, zones, region, exhibit } from "./catalog";
import { useSpeech } from "./useSpeech";
import { profiles } from "./profiles";
import "./style.css";
import "./exhibit.css";
const icons = {
  play: "M7 4l13 8-13 8Z",
  pause: "M8 5v14M16 5v14",

  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7h.01",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  leaf: "M3 21 15 9 M6 18C0 7 12 5 21 3c0 11-4 19-15 15Z",
  drag: "M3 12h18M8 7l-5 5 5 5M16 7l5 5-5 5",
  book: "M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14",
  back: "M15 5l-7 7 7 7",
  down: "M5 9l7 7 7-7",
  close: "M5 5l14 14M19 5L5 19",

  sound: "M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5",
  globe:
    "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M2 12h20 M12 2q-9 10 0 20q9-10 0-20",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  reset: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5",
  arrow: "M9 5l7 7-7 7",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}
function readLocation() {
  return (
    Object.values(animals).find((a) => a.key === location.hash.slice(1))?.id ??
    0
  );
}
function App() {
  const [lang, setLang] = useState<0 | 1>(0);
  const [sound, setSound] = useState(true);
  const [id, setId] = useState(readLocation);
  const [zoomed, setZoomed] = useState(false);
  const [motion, setMotion] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [canWalk, setCanWalk] = useState(false);
  const [walking, setWalking] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<"model" | "photo" | "unavailable">(
    "unavailable",
  );
  const [details, setDetails] = useState(
    () => matchMedia("(min-width:961px) and (min-height:600px)").matches,
  );
  useLayoutEffect(() => {
    const wide = matchMedia("(min-width:961px) and (min-height:600px)");
    const update = () => setDetails(wide.matches);
    wide.addEventListener("change", update);
    return () => wide.removeEventListener("change", update);
  }, []);
  const [hover, setHover] = useState(0);
  const [status, ready] = useState<"loading" | "ready" | "error">("loading");
  const [filter, setFilter] = useState(-1);
  const [search, setSearch] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const word = useRef<HTMLButtonElement>(null);
  const pins = useRef<HTMLButtonElement[]>([]);
  const map = useRef<ReturnType<typeof mountMap> | null>(null);
  const { speak, stop, speaking, notice } = useSpeech();
  const cn = !!lang;
  const key = cn ? "zh" : "en";
  const title = cn ? "野生动物园" : "Wild Pals";
  const audioTitle = cn
    ? sound
      ? "静音"
      : "开启声音"
    : sound
      ? "Mute"
      : "Unmute";
  const zone = id ? region(id) : null;
  const ids = zone?.ids ?? [];
  const at = ids.indexOf(id);
  const name = (n: number) => animals[n]?.[key];
  function play(n: number) {
    if (n && sound) speak(animals[n].key, name(n), lang);
  }
  function visit(n: number) {
    dialog.current?.close();
    stop();
    play(n);
    if (n === id) return;
    history.pushState(null, "", "#" + (n ? animals[n].key : "map"));
    setId(n);
  }
  const tap = useEffectEvent((n: number) => {
    if (n) visit(n);
  });
  useLayoutEffect(() => {
    const api = mountMap(
      canvas.current!,
      pins.current,
      word.current!,
      setHover,
      tap,
      setMode,
      setCanWalk,
      setPlaying,
      setZoomed,
      ready,
    );
    map.current = api;
    const sync = () => {
      stop();
      dialog.current?.close();
      setId(readLocation());
    };
    window.addEventListener("hashchange", sync);
    return () => {
      api.dispose();
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  useLayoutEffect(() => {
    map.current?.setMotion(motion);
  }, [motion]);
  useLayoutEffect(() => {
    map.current?.setPanel(details);
  }, [details]);
  useLayoutEffect(() => {
    setWalking(false);
    map.current?.show(id);
    document
      .querySelector(".rail [aria-pressed=true]")
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [id]);
  useLayoutEffect(() => {
    document.documentElement.lang = cn ? "zh-CN" : "en";
    document.title = id ? name(id) + " · " + title : title;
    map.current?.placeWord();
  }, [lang, id, hover]);
  function audio(enabled: boolean, language: 0 | 1) {
    setSound(enabled);
    setLang(language);
    stop();
    if (id && enabled)
      speak(animals[id].key, animals[id][language ? "zh" : "en"], language);
  }
  function browse(index = -1) {
    stop();
    setFilter(index);
    setSearch("");
    dialog.current?.showModal();
    dialog.current?.querySelector(".grid")?.scrollTo(0, 0);
  }
  const results = (
    filter < 0 ? zones.flatMap((z) => z.ids) : zones[filter].ids
  ).filter((n) =>
    (animals[n].en + " " + animals[n].zh)
      .toLowerCase()
      .includes(search.toLowerCase().trim()),
  );
  const profile = profiles[id];
  const listening = id > 0 && speaking === animals[id].key + ":intro";
  // Mirrors the wording baked into the recorded intro, used only as a fallback.
  const introText =
    id > 0
      ? lang
        ? `${animals[id].zh}。它住在${profile[1]}。它吃${profile[3]}。${profile[5]}`
        : `${animals[id].en}. It lives in ${profile[0]}. It eats ${profile[2]}. ${profile[4]}`
      : "";
  const about = cn ? "动物介绍" : "About";
  const bookTitle = cn ? "动物图鉴" : "Animals";
  return (
    <>
      <main
        id="world"
        data-status={status}
        data-exhibit={animals[id]?.key || "map"}
      >
        <canvas ref={canvas} aria-label={id ? name(id) : title} />
        <div id="pins">
          {zones.map((z, i) => (
            <button
              key={z.en}
              className="pin"
              hidden
              ref={(el) => {
                if (el) pins.current[i] = el;
              }}
              onClick={() => visit(z.ids[0])}
            >
              <i style={{ backgroundColor: z.color }} />
              {z[key]}
              <Icon name="arrow" />
            </button>
          ))}
        </div>
        <button
          id="word"
          hidden={!hover || !!id}
          ref={word}
          onClick={() => visit(hover)}
        >
          {name(hover)}
          <Icon name="arrow" />
        </button>
        {status !== "ready" && (
          <div className="loading">
            {status === "loading" ? (
              <span />
            ) : (
              <button onClick={() => map.current?.show(id)}>
                {cn ? "重新加载" : "Retry"}
              </button>
            )}
          </div>
        )}
      </main>
      <header>
        {id ? (
          <button className="back chip" onClick={() => visit(0)}>
            <Icon name="back" />
            {cn ? "全园" : "Map"}
          </button>
        ) : (
          <div id="brand">
            <svg viewBox="0 0 48 48" fill="currentColor">
              <ellipse
                cx="8"
                cy="20"
                rx="5"
                ry="7"
                transform="rotate(-24 8 20)"
              />
              <ellipse cx="18" cy="10" rx="5" ry="7" />
              <ellipse cx="31" cy="10" rx="5" ry="7" />
              <ellipse
                cx="41"
                cy="20"
                rx="5"
                ry="7"
                transform="rotate(24 41 20)"
              />
              <path d="M24 20C17 20 7 32 8 39C10 48 19 42 24 42S38 48 40 39C41 32 31 20 24 20" />
            </svg>{" "}
            <span>{title}</span>
          </div>
        )}
        {id > 0 && (
          <button
            className="location chip"
            onClick={() => browse(zones.indexOf(zone!))}
          >
            {exhibit(id, cn)}
            <Icon name="down" />
          </button>
        )}
        <aside>
          <button
            id="sound"
            aria-label={audioTitle}
            title={audioTitle}
            onClick={() => audio(!sound, lang)}
          >
            <Icon name={sound ? "sound" : "mute"} />
          </button>
          <button id="lang" onClick={() => audio(sound, lang ? 0 : 1)}>
            <Icon name="globe" />
            {lang ? "EN" : "中文"}
          </button>
        </aside>
      </header>
      <button
        className={"guide chip " + (id ? "corner" : "")}
        onClick={() => browse()}
        aria-label={bookTitle}
      >
        <Icon name="book" />
        <span>{bookTitle}</span>
        <b>{Object.keys(animals).length}</b>
      </button>
      {id > 0 && (
        <>
          {details ? (
            <article className="profile" aria-label={about}>
              <div className="profileHead">
                <div className="eyebrow">{zone![key]}</div>
                <button
                  aria-label={cn ? "收起介绍" : "Hide facts"}
                  onClick={() => {
                    stop();
                    setDetails(false);
                  }}
                >
                  <Icon name="close" />
                </button>
              </div>
              <h2>{name(id)}</h2>
              <button
                className="listen"
                aria-pressed={listening}
                aria-label={
                  cn
                    ? listening
                      ? "停止讲解"
                      : "听讲解"
                    : listening
                      ? "Stop the intro"
                      : "Listen to the intro"
                }
                onClick={() =>
                  listening
                    ? stop()
                    : speak(animals[id].key, introText, lang, true)
                }
              >
                <Icon name={listening ? "pause" : "play"} />
                {cn ? (listening ? "停止" : "听讲解") : listening ? "Stop" : "Listen"}
              </button>
              <p>{profile[4 + lang]}</p>
              <dl>
                <div>
                  <Icon name="pin" />
                  <dt>{cn ? "栖息地" : "Habitat"}</dt>
                  <dd>{profile[lang]}</dd>
                </div>
                <div>
                  <Icon name="leaf" />
                  <dt>{cn ? "食物" : "Diet"}</dt>
                  <dd>{profile[2 + lang]}</dd>
                </div>
              </dl>
            </article>
          ) : (
            <button className="chip about" onClick={() => setDetails(true)}>
              <Icon name="info" />
              {about}
            </button>
          )}
          <div
            className="angles"
            data-mode={mode}
            role="group"
            aria-label={cn ? "观察方式" : "View controls"}
          >
            {status === "ready" && mode !== "unavailable" && (
              <button
                className="mode"
                onClick={() => map.current?.togglePhoto()}
              >
                {mode === "model"
                  ? cn
                    ? "看原图"
                    : "Photo"
                  : cn
                    ? "看模型"
                    : "3D"}
              </button>
            )}
            <span>
              <Icon name="drag" />
              {mode !== "model"
                ? zoomed
                  ? cn
                    ? "拖动平移"
                    : "Drag to pan"
                  : cn
                    ? "滚动或双指缩放"
                    : "Scroll or pinch to zoom"
                : playing
                  ? cn
                    ? "自动旋转中"
                    : "Auto rotating"
                  : cn
                    ? "拖动旋转"
                    : "Drag to rotate"}
            </span>
            {status === "ready" && mode === "model" && (
              <button
                className="autoSpin"
                aria-pressed={playing}
                aria-label={
                  playing
                    ? cn
                      ? "暂停转动"
                      : "Pause rotation"
                    : cn
                      ? "自动转动"
                      : "Auto rotate"
                }
                title={
                  playing
                    ? cn
                      ? "暂停转动"
                      : "Pause rotation"
                    : cn
                      ? "自动转动"
                      : "Auto rotate"
                }
                onClick={() => map.current?.toggleSpin()}
              >
                <Icon name={playing ? "pause" : "play"} />
              </button>
            )}
            {status === "ready" && mode === "model" && canWalk && (
              <button
                className="mode walk"
                aria-pressed={walking}
                onClick={() => {
                  map.current?.setWalking(!walking);
                  setWalking(!walking);
                  setMotion(true);
                }}
              >
                {cn ? (walking ? "站立" : "行走") : walking ? "Stand" : "Walk"}
              </button>
            )}
            {status === "ready" && mode === "model" && (
              <button
                className="mode motion"
                aria-pressed={motion}
                onClick={() => setMotion((v) => !v)}
              >
                {cn
                  ? motion
                    ? "暂停动作"
                    : "开启动作"
                  : motion
                    ? "Pause motion"
                    : "Play motion"}
              </button>
            )}
          </div>
          <div className="speaker">
            <button
              className="chip"
              aria-label={cn ? "上一只" : "Previous"}
              onClick={() => visit(ids[(at + ids.length - 1) % ids.length])}
            >
              <Icon name="back" />
            </button>
            <button className="chip repeat" onClick={() => audio(true, lang)}>
              {name(id)}
              <Icon name={sound ? "sound" : "mute"} />
            </button>
            <button
              className="chip"
              aria-label={cn ? "下一只" : "Next"}
              onClick={() => visit(ids[(at + 1) % ids.length])}
            >
              <Icon name="arrow" />
            </button>
          </div>
          <nav className="rail" aria-label={zone![key]}>
            {ids.map((n) => (
              <button
                key={n}
                title={name(n)}
                aria-pressed={id === n}
                onClick={() => visit(n)}
              >
                <img src={photo(n)} alt={name(n)} />
              </button>
            ))}
          </nav>
        </>
      )}
      <section className={id ? "inside" : ""}>
        {(
          [
            ["plus", "Zoom in", "放大"],
            ["minus", "Zoom out", "缩小"],
            ["reset", "Recenter", "回到中心"],
          ] as const
        ).map(([k, en, zh]) => (
          <button
            key={k}
            id={k}
            aria-label={cn ? zh : en}
            title={cn ? zh : en}
            onClick={() =>
              k === "reset"
                ? map.current?.reset()
                : map.current?.magnify(k === "plus" ? 1.28 : 1 / 1.28)
            }
          >
            <Icon name={k} />
          </button>
        ))}
      </section>
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="catalog">
          <div className="heading">
            <h2>
              {bookTitle} <small>{results.length}</small>
            </h2>
            <button
              aria-label={cn ? "关闭" : "Close"}
              onClick={() => dialog.current?.close()}
            >
              <Icon name="close" />
            </button>
          </div>
          <input
            type="search"
            value={search}
            placeholder={
              cn ? "搜索中英文名称" : "Search by English or Chinese name"
            }
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="filters">
            {[cn ? "全部" : "All", ...zones.map((z) => z[key])].map(
              (label, i) => (
                <button
                  key={i}
                  aria-pressed={filter === i - 1}
                  onClick={() => {
                    setFilter(i - 1);
                    dialog.current?.querySelector(".grid")?.scrollTo(0, 0);
                  }}
                >
                  {label}
                </button>
              ),
            )}
          </div>
          <div className="grid">
            {results.map((n) => (
              <button
                key={n}
                data-key={animals[n].key}
                onClick={() => visit(n)}
              >
                <img loading="lazy" src={photo(n)} alt="" />
                {name(n)}
              </button>
            ))}
            {!results.length && (
              <p>{cn ? "没有匹配的动物" : "No animals found"}</p>
            )}
          </div>
        </div>
      </dialog>
      <output hidden={!notice}>
        {cn
          ? "请点按动物播放，或检查设备语音设置"
          : "Tap an animal to play or check device speech settings"}
      </output>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
