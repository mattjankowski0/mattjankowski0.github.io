(() => {
  const LASTFM_USER = "swagkushkilla";
  const LASTFM_ENDPOINT = `https://lastfm-last-played.biancarosa.com.br/${encodeURIComponent(LASTFM_USER)}/latest-song`;
  const LASTFM_PROFILE = `https://www.last.fm/user/${encodeURIComponent(LASTFM_USER)}`;

  // --- Tab navigation (hash-synced) ---
  const navItems = Array.from(document.querySelectorAll(".nav li[data-tab]"));
  const panels = Array.from(document.querySelectorAll(".tab-panel"));
  const validTabs = new Set(navItems.map((li) => li.dataset.tab));

  function activateTab(tabName) {
    const target = validTabs.has(tabName) ? tabName : "home";
    document.body.classList.toggle("on-home", target === "home");
    navItems.forEach((li) => {
      li.classList.toggle("selected", li.dataset.tab === target);
    });
    panels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${target}`);
    });
  }

  function syncFromHash() {
    const hash = window.location.hash.replace(/^#/, "").toLowerCase();
    activateTab(hash || "home");
  }

  navItems.forEach((li) => {
    li.addEventListener("click", (e) => {
      const link = li.querySelector("a");
      if (link) {
        e.preventDefault();
        const tab = li.dataset.tab;
        if (window.location.hash !== `#${tab}`) {
          history.replaceState(null, "", `#${tab}`);
        }
        activateTab(tab);
      }
    });
  });

  window.addEventListener("hashchange", syncFromHash);
  syncFromHash();

  // --- Spotify listening status via Last.fm ---
  const statusEl = document.getElementById("track-status");
  const cardEl = document.getElementById("track-card");
  const titleEl = document.getElementById("song-title");
  const albumEl = document.getElementById("song-album");
  const artEl = document.getElementById("album-art");
  const footerListeningEl = document.getElementById("footer-listening");

  function setFallback(message) {
    statusEl.textContent = "listening:";
    statusEl.classList.remove("is-live");
    titleEl.textContent = message;
    albumEl.textContent = `last.fm/user/${LASTFM_USER}`;
    cardEl.href = LASTFM_PROFILE;
  }

  function spotifySearchUrl(artist, track) {
    const query = [artist, track].filter(Boolean).join(" ");
    return `https://open.spotify.com/search/${encodeURIComponent(query)}`;
  }

  async function fetchLatestTrack() {
    try {
      const res = await fetch(LASTFM_ENDPOINT, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (!data || !data.track || !data.track.name) {
        setFallback("no recent scrobbles yet — open last.fm");
        return;
      }

      const track = data.track;
      const artist = (track.artist && track.artist["#text"]) || "";
      const name = track.name || "";
      const album = (track.album && track.album["#text"]) || "";
      const isNowPlaying = Boolean(
        track["@attr"] && track["@attr"].nowplaying === "true"
      );

      const images = Array.isArray(track.image) ? track.image : [];
      const coverObj =
        images.find((i) => i.size === "medium" && i["#text"]) ||
        images.find((i) => i.size === "large" && i["#text"]) ||
        images.find((i) => i["#text"]);

      statusEl.textContent = isNowPlaying
        ? "listening now on spotify:"
        : "last listened to:";
      statusEl.classList.toggle("is-live", isNowPlaying);

      const displayTitle = artist ? `${artist} - ${name}` : name;
      titleEl.textContent = displayTitle;
      albumEl.textContent = album ? `${album} · open in spotify ↗` : "open in spotify ↗";

      const spotUrl = spotifySearchUrl(artist, name);
      cardEl.href = spotUrl;
      cardEl.title = `open "${displayTitle.toLowerCase()}" on spotify`;

      if (footerListeningEl) {
        footerListeningEl.href = spotUrl;
        footerListeningEl.textContent = isNowPlaying
          ? `listening: ${name} ↗`
          : "listening ↗";
      }

      if (coverObj && coverObj["#text"]) {
        const img = document.createElement("img");
        img.src = coverObj["#text"];
        img.alt = album || name;
        img.loading = "lazy";
        artEl.innerHTML = "";
        artEl.appendChild(img);
      }
    } catch (_err) {
      setFallback("view recent tracks on last.fm");
    }
  }

  fetchLatestTrack();
  setInterval(fetchLatestTrack, 30000);

  // --- Retro visitor counter (Abacus) ---
  const visitEl = document.getElementById("visit-count");
  if (visitEl) {
    const COUNTER_KEY = "mattjankowski0.github.io/visits";
    const alreadyCounted = sessionStorage.getItem("visit_counted") === "1";
    const action = alreadyCounted ? "get" : "hit";

    fetch(`https://abacus.jasoncameron.dev/${action}/${COUNTER_KEY}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        if (typeof data.value === "number") {
          visitEl.textContent = String(data.value).padStart(5, "0");
          sessionStorage.setItem("visit_counted", "1");
        }
      })
      .catch(() => {
        visitEl.textContent = "-----";
      });
  }

  // --- Lightbox for home gallery pics & gifs (jetskis.xyz style) ---
  const galleryEl = document.getElementById("home-gallery");
  const lightboxEl = document.getElementById("lightbox");
  if (galleryEl && lightboxEl && lightboxEl.showModal) {
    const fullImg = lightboxEl.querySelector("img");
    galleryEl.addEventListener("click", (e) => {
      const trigger = e.target.closest(".lightbox-trigger");
      if (!trigger) return;
      const thumb = trigger.querySelector("img");
      if (!thumb) return;
      fullImg.src = trigger.dataset.full || thumb.currentSrc || thumb.src;
      fullImg.alt = thumb.alt || "";
      lightboxEl.showModal();
    });
    lightboxEl.addEventListener("click", () => lightboxEl.close());
    lightboxEl.addEventListener("close", () => fullImg.removeAttribute("src"));
  }
})();
