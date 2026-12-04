/**
 * site-features.js - LXVOID COMMUNITY Shared Features
 * 1. Global Announcement Ticker (from Firestore site_settings/announcement)
 * 2. Trending Lo-Fi & Custom Owner Music Player (YouTube, Direct MP3, & Uploaded Audio)
 *    with Cross-Page Continuous Playback & Mobile-Compact / Collapsible UI
 */

(function () {
    'use strict';

    // ================= 1. GLOBAL ANNOUNCEMENT BANNER =================
    async function initAnnouncement() {
        if (sessionStorage.getItem('lxvoid_announcement_closed')) return;

        // Jangan tampilkan banner pengumuman di halaman Sosial / Links (links.html)
        const path = window.location.pathname.toLowerCase();
        if (path.endsWith('links.html') || path.endsWith('/links') || path.endsWith('/links/') || document.body.classList.contains('lynkid-body')) {
            return;
        }

        const projectId = 'ff-ft-1c86d';
        const docUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/site_settings/announcement`;

        try {
            const res = await fetch(docUrl);
            if (!res.ok) return;
            const data = await res.json();
            const fields = data.fields;
            if (!fields) return;

            const active = fields.active?.booleanValue;
            const text = fields.text?.stringValue;
            const tag = fields.tag?.stringValue || 'INFO RESMI';
            const safeUrl = sanitizeSafeUrl(fields.url?.stringValue);

            if (active && text) {
                const bar = document.createElement('div');
                bar.className = 'announcement-bar';
                bar.id = 'global-announcement-bar';

                let contentHtml = `<span class="announcement-tag">📢 ${escapeHtml(tag)}</span>`;
                if (safeUrl) {
                    contentHtml += `<span class="announcement-text"><a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a></span>`;
                } else {
                    contentHtml += `<span class="announcement-text">${escapeHtml(text)}</span>`;
                }

                bar.innerHTML = `
                    <div class="announcement-main">${contentHtml}</div>
                    <button type="button" class="announcement-close-btn" title="Tutup Pengumuman" aria-label="Tutup">&times;</button>
                `;

                bar.querySelector('.announcement-close-btn').addEventListener('click', () => {
                    bar.style.opacity = '0';
                    bar.style.height = '0';
                    bar.style.padding = '0';
                    setTimeout(() => bar.remove(), 300);
                    sessionStorage.setItem('lxvoid_announcement_closed', '1');
                });

                document.body.insertAdjacentElement('afterbegin', bar);
            }
        } catch (e) {
            console.debug('Announcement check:', e.message);
        }
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
    }

    function sanitizeSafeUrl(rawUrl) {
        const url = (rawUrl || '').trim();
        if (!url) return '';
        if (/^(https?:\/\/|\/(?!\/)|[a-zA-Z0-9._-]+\.html(?:[?#].*)?$|#)/i.test(url)) {
            return url;
        }
        return '';
    }

    function sanitizeHttpUrl(rawUrl) {
        const url = (rawUrl || '').trim();
        if (!url) return '';
        try {
            const parsed = new URL(url);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
                return parsed.href;
            }
        } catch (e) {}
        return '';
    }

    // ================= 2. TRENDING & CUSTOM OWNER PLAYLIST =================
    const DEFAULT_PLAYLIST = [
        {
            title: "Death Bed (Coffee)",
            artist: "Powfu / Beabadoobee",
            type: "direct",
            src: "https://cdn.jsdelivr.net/gh/pramit-marattha/lofi-music-player-vanilla-javascript@master/sounds/songs/Death%20Bed.mp3"
        },
        {
            title: "I'm Closing My Eyes",
            artist: "potsu ft. Shiloh Dynasty",
            type: "direct",
            src: "https://cdn.jsdelivr.net/gh/pramit-marattha/lofi-music-player-vanilla-javascript@master/sounds/songs/i%27m%20closing%20my%20eyes%20(feat.%20shiloh).mp3"
        },
        {
            title: "Can We Kiss Forever?",
            artist: "Kina ft. Adriana Proenza",
            type: "direct",
            src: "https://cdn.jsdelivr.net/gh/pramit-marattha/lofi-music-player-vanilla-javascript@master/sounds/songs/Can%20We%20Kiss%20Forever%20.mp3"
        },
        {
            title: "5:32 PM (Chill Beats)",
            artist: "The Deli",
            type: "direct",
            src: "https://cdn.jsdelivr.net/gh/pramit-marattha/lofi-music-player-vanilla-javascript@master/sounds/songs/5%2032pm.mp3"
        },
        {
            title: "Affection",
            artist: "Jinsang",
            type: "direct",
            src: "https://cdn.jsdelivr.net/gh/pramit-marattha/lofi-music-player-vanilla-javascript@master/sounds/songs/Affection.mp3"
        },
        {
            title: "Controlla (Lo-Fi)",
            artist: "Idealism",
            type: "direct",
            src: "https://cdn.jsdelivr.net/gh/pramit-marattha/lofi-music-player-vanilla-javascript@master/sounds/songs/controlla.mp3"
        },
        {
            title: "Coffee Breath",
            artist: "Sofia Mills Lofi",
            type: "direct",
            src: "https://cdn.jsdelivr.net/gh/pramit-marattha/lofi-music-player-vanilla-javascript@master/sounds/songs/Coffee%20Breath.mp3"
        },
        {
            title: "My New Love",
            artist: "Elijah Who",
            type: "direct",
            src: "https://cdn.jsdelivr.net/gh/pramit-marattha/lofi-music-player-vanilla-javascript@master/sounds/songs/my%20new%20love.mp3"
        },
        {
            title: "Walk But in a Garden",
            artist: "LLusion",
            type: "direct",
            src: "https://cdn.jsdelivr.net/gh/pramit-marattha/lofi-music-player-vanilla-javascript@master/sounds/songs/walk%20but%20in%20a%20garden.mp3"
        },
        {
            title: "Warm Breeze",
            artist: "Lofi Girl Aesthetic",
            type: "direct",
            src: "https://cdn.jsdelivr.net/gh/pramit-marattha/lofi-music-player-vanilla-javascript@master/sounds/songs/warm%20breeze.mp3"
        }
    ];

    let activePlaylist = [...DEFAULT_PLAYLIST];
    let audio = null;
    let ytPlayer = null;
    let ytReady = false;
    let pendingYTAction = null;
    let isPlaying = false;
    let currentTrackIndex = 0;
    let saveTimeThrottle = null;
    const blobCache = {}; // In-memory Blob URL cache

    // Fetch custom music added by Owner in Firestore
    async function fetchCustomMusic() {
        const projectId = 'ff-ft-1c86d';
        const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/custom_music`;
        try {
            const res = await fetch(url);
            if (!res.ok) return [];
            const data = await res.json();
            if (!data.documents) return [];

            const customList = [];
            data.documents.forEach(doc => {
                const f = doc.fields;
                if (!f) return;
                const active = f.active?.booleanValue !== false;
                if (!active) return;

                const id = doc.name.split('/').pop();
                const type = f.type?.stringValue || 'direct'; // 'youtube' | 'direct' | 'uploaded'
                const title = f.title?.stringValue || 'Custom Track';
                const artist = f.artist?.stringValue || 'Custom Music';
                const trackUrl = type === 'direct' ? sanitizeHttpUrl(f.url?.stringValue || '') : (f.url?.stringValue || '');
                const youtubeId = (f.youtubeId?.stringValue || '').replace(/[^a-zA-Z0-9_-]/g, '');
                const numChunks = parseInt(f.numChunks?.integerValue || '0', 10);
                const mimeType = f.mimeType?.stringValue || 'audio/mpeg';

                if (type === 'direct' && !trackUrl) return;

                customList.push({
                    id: id,
                    title: title,
                    artist: artist,
                    type: type,
                    src: trackUrl,
                    youtubeId: youtubeId,
                    numChunks: numChunks,
                    mimeType: mimeType,
                    isCustom: true
                });
            });

            return customList;
        } catch (e) {
            console.debug('Custom music check:', e.message);
            return [];
        }
    }

    // Initialize YouTube IFrame Background Player
    function initYouTubeEngine() {
        if (!document.getElementById('yt-iframe-api-script')) {
            const tag = document.createElement('script');
            tag.id = 'yt-iframe-api-script';
            tag.src = "https://www.youtube.com/iframe_api";
            document.head.appendChild(tag);
        }

        const prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
            if (prevReady) prevReady();
            createYTPlayerInstance();
        };

        if (window.YT && window.YT.Player) {
            createYTPlayerInstance();
        }
    }

    function createYTPlayerInstance() {
        if (ytPlayer || !window.YT || !window.YT.Player) return;

        let wrap = document.getElementById('yt-bg-player-wrap');
        if (!wrap) {
            wrap = document.createElement('div');
            wrap.id = 'yt-bg-player-wrap';
            // In-viewport 1x1 bottom-left pixel, opacity 0.01, pointer-events none
            // In-viewport positioning prevents mobile Chrome/Android from freezing background playback
            wrap.style.cssText = 'position:fixed;bottom:0;left:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:-999;overflow:hidden;';
            const inner = document.createElement('div');
            inner.id = 'yt-bg-player';
            wrap.appendChild(inner);
            document.body.appendChild(wrap);
        }

        try {
            ytPlayer = new window.YT.Player('yt-bg-player', {
                height: '100',
                width: '100',
                videoId: '',
                playerVars: {
                    autoplay: 1,
                    controls: 0,
                    disablekb: 1,
                    fs: 0,
                    playsinline: 1,
                    enablejsapi: 1,
                    origin: window.location.origin
                },
                events: {
                    onReady: (event) => {
                        ytReady = true;
                        try {
                            event.target.unMute();
                            event.target.setVolume(80);
                        } catch (e) {}

                        if (pendingYTAction) {
                            try {
                                event.target.loadVideoById({
                                    videoId: pendingYTAction.videoId,
                                    startSeconds: pendingYTAction.startSeconds || 0
                                });
                                if (pendingYTAction.autoPlay) {
                                    event.target.playVideo();
                                    isPlaying = true;
                                    sessionStorage.setItem('lxvoid_lofi_playing', '1');
                                    sessionStorage.setItem('lxvoid_lofi_playing_intent', '1');
                                    updatePlayerUI(true);
                                    clearResumeHint();
                                }
                            } catch (err) {
                                console.warn('YT onReady action error:', err);
                            }
                            pendingYTAction = null;
                        } else {
                            const cur = activePlaylist[currentTrackIndex];
                            if (cur && cur.type === 'youtube') {
                                const shouldPlay = sessionStorage.getItem('lxvoid_lofi_playing') === '1' || sessionStorage.getItem('lxvoid_lofi_playing_intent') === '1';
                                const savedTime = parseFloat(sessionStorage.getItem('lxvoid_lofi_time') || '0');
                                event.target.loadVideoById({
                                    videoId: cur.youtubeId,
                                    startSeconds: savedTime || 0
                                });
                                if (shouldPlay) {
                                    event.target.playVideo();
                                    isPlaying = true;
                                    sessionStorage.setItem('lxvoid_lofi_playing', '1');
                                    sessionStorage.setItem('lxvoid_lofi_playing_intent', '1');
                                    updatePlayerUI(true);
                                    clearResumeHint();
                                }
                            }
                        }
                    },
                    onStateChange: (e) => {
                        if (e.data === window.YT.PlayerState.PLAYING) {
                            isPlaying = true;
                            sessionStorage.setItem('lxvoid_lofi_playing', '1');
                            sessionStorage.setItem('lxvoid_lofi_playing_intent', '1');
                            updatePlayerUI(true);
                            clearResumeHint();
                        } else if (e.data === window.YT.PlayerState.PAUSED) {
                            // Only set false if not navigating to another page
                            if (sessionStorage.getItem('lxvoid_lofi_navigating') !== '1') {
                                isPlaying = false;
                                sessionStorage.setItem('lxvoid_lofi_playing', '0');
                                updatePlayerUI(false);
                            }
                        } else if (e.data === window.YT.PlayerState.ENDED) {
                            nextTrack(true);
                        }
                    },
                    onError: (e) => {
                        console.warn('YouTube engine error:', e.data);
                        if (e.data === 150 || e.data === 101) {
                            nextTrack(true);
                        }
                    }
                }
            });
        } catch (err) {
            console.debug('YT Player init:', err);
        }
    }

    // Fetch and reassemble chunked audio uploaded by Owner, with Cache Storage persistence
    async function getUploadedBlobUrl(track) {
        if (blobCache[track.id]) {
            return blobCache[track.id];
        }

        // Try local Cache Storage first (instant retrieval across page transitions!)
        if ('caches' in window) {
            try {
                const cache = await caches.open('lxvoid-audio-v1');
                const matched = await cache.match(`/lxvoid-audio/${track.id}`);
                if (matched) {
                    const blob = await matched.blob();
                    const blobUrl = URL.createObjectURL(blob);
                    blobCache[track.id] = blobUrl;
                    return blobUrl;
                }
            } catch (cacheErr) {
                console.debug('CacheStorage check:', cacheErr);
            }
        }

        // Fetch from Firestore REST API chunks if not in cache
        const projectId = 'ff-ft-1c86d';
        const chunks = [];
        const numChunks = track.numChunks || 1;

        for (let i = 0; i < numChunks; i++) {
            const chunkUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/custom_music_chunks/${track.id}_${i}`;
            const res = await fetch(chunkUrl);
            if (!res.ok) throw new Error(`Gagal memuat chunk ${i}`);
            const data = await res.json();
            const chunkBase64 = data.fields?.data?.stringValue || '';
            chunks.push(chunkBase64);
        }

        const fullBase64 = chunks.join('');
        const binary = atob(fullBase64);
        const len = binary.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binary.charCodeAt(i);
        }

        const blob = new Blob([bytes], { type: track.mimeType || 'audio/mpeg' });
        const blobUrl = URL.createObjectURL(blob);
        blobCache[track.id] = blobUrl;

        // Persist to Cache Storage for instant retrieval on next pages
        if ('caches' in window) {
            try {
                const cache = await caches.open('lxvoid-audio-v1');
                await cache.put(`/lxvoid-audio/${track.id}`, new Response(blob, {
                    headers: { 'Content-Type': track.mimeType || 'audio/mpeg' }
                }));
            } catch (e) {}
        }

        return blobUrl;
    }

    async function initMusicPlayer() {
        // 1. Instantly read custom songs from localStorage cache (0ms delay for seamless user gesture)
        let cachedSongs = [];
        try {
            const raw = localStorage.getItem('lxvoid_cached_custom_music');
            if (raw) cachedSongs = JSON.parse(raw);
        } catch (e) {}

        if (Array.isArray(cachedSongs) && cachedSongs.length > 0) {
            activePlaylist = [...cachedSongs, ...DEFAULT_PLAYLIST];
        } else {
            activePlaylist = [...DEFAULT_PLAYLIST];
        }

        // Background update of custom music without blocking playback start
        fetchCustomMusic().then(freshSongs => {
            if (Array.isArray(freshSongs) && freshSongs.length >= 0) {
                try {
                    localStorage.setItem('lxvoid_cached_custom_music', JSON.stringify(freshSongs));
                } catch (e) {}
                const cur = activePlaylist[currentTrackIndex];
                activePlaylist = [...freshSongs, ...DEFAULT_PLAYLIST];
                if (cur) {
                    const newIdx = activePlaylist.findIndex(t => (t.id && t.id === cur.id) || (t.title === cur.title));
                    if (newIdx !== -1) {
                        currentTrackIndex = newIdx;
                        sessionStorage.setItem('lxvoid_lofi_track_idx', currentTrackIndex.toString());
                    }
                }
            }
        }).catch(err => console.debug('Background custom music refresh:', err));

        const wasNavigating = sessionStorage.getItem('lxvoid_lofi_navigating') === '1';
        const hasSession = sessionStorage.getItem('lxvoid_lofi_session') === '1';
        const savedTrackId = sessionStorage.getItem('lxvoid_lofi_track_id');
        const savedTrackTitle = sessionStorage.getItem('lxvoid_lofi_track_title');
        const savedTrackIdxStr = sessionStorage.getItem('lxvoid_lofi_track_idx');

        if (!hasSession || !wasNavigating || (savedTrackId === null && savedTrackIdxStr === null)) {
            // Fresh visit to website: Pick a RANDOM song from playlist
            currentTrackIndex = Math.floor(Math.random() * activePlaylist.length);
            sessionStorage.setItem('lxvoid_lofi_track_idx', currentTrackIndex.toString());
            sessionStorage.setItem('lxvoid_lofi_session', '1');
        } else {
            // Internal page transition: match exact track by ID or Title or index
            let foundIdx = -1;
            if (savedTrackId) {
                foundIdx = activePlaylist.findIndex(t => t.id && t.id === savedTrackId);
            }
            if (foundIdx === -1 && savedTrackTitle) {
                foundIdx = activePlaylist.findIndex(t => t.title && t.title === savedTrackTitle);
            }
            if (foundIdx !== -1) {
                currentTrackIndex = foundIdx;
            } else {
                const parsed = parseInt(savedTrackIdxStr, 10);
                currentTrackIndex = (!isNaN(parsed) && parsed >= 0 && parsed < activePlaylist.length) ? parsed : 0;
            }
        }

        sessionStorage.removeItem('lxvoid_lofi_navigating');

        // Create HTML5 Audio instance (preload 'none' agar tidak boros bandwidth sebelum user klik Play)
        audio = new Audio();
        audio.preload = 'none';
        audio.volume = 0.65;

        // Sync playback time to sessionStorage
        audio.addEventListener('timeupdate', () => {
            if (!saveTimeThrottle) {
                saveTimeThrottle = setTimeout(() => {
                    saveTimeThrottle = null;
                    if (audio && !audio.paused) {
                        sessionStorage.setItem('lxvoid_lofi_time', audio.currentTime.toString());
                    }
                }, 400);
            }
        });

        audio.addEventListener('ended', () => {
            nextTrack(true);
        });

        // Create UI
        createMusicPlayerUI();

        // Restore playback position ONLY if user was actively playing music on previous page
        const savedPlaying = sessionStorage.getItem('lxvoid_lofi_playing') === '1' || sessionStorage.getItem('lxvoid_lofi_playing_intent') === '1';
        const savedTime = parseFloat(sessionStorage.getItem('lxvoid_lofi_time') || '0');
        const navTime = parseInt(sessionStorage.getItem('lxvoid_lofi_nav_time') || '0', 10);
        const elapsed = navTime ? Math.max(0, (Date.now() - navTime) / 1000) : 0;

        if (savedPlaying) {
            await loadTrack(currentTrackIndex, savedTime + Math.min(elapsed, 1.2));
            attemptPlay();
        } else {
            updatePlayerUI(false);
        }

        setupLinkPersistence();
        setupLinkPrefetch();
    }

    function createMusicPlayerUI() {
        if (document.getElementById('floating-music-player')) return;

        const player = document.createElement('div');
        player.className = 'floating-music-player';
        player.id = 'floating-music-player';
        player.title = 'Putar Musik LXVOID';

        // Default minimized agar tidak menutupi konten/tombol saat pertama kali membuka web
        // Baru membesar jika user sebelumnya secara eksplisit membukanya ('0')
        const minPref = localStorage.getItem('lxvoid_lofi_minimized');
        const isMinimized = minPref !== '0';
        if (isMinimized) {
            player.classList.add('is-mini');
        }

        const track = activePlaylist[currentTrackIndex] || activePlaylist[0];

        player.innerHTML = `
            <div class="music-mini-icon" id="music-mini-icon" title="Ketuk untuk perbesar pemutar musik">🎵</div>
            <div class="music-btn-group">
                <button type="button" class="music-play-btn" id="music-toggle-btn" aria-label="Play/Pause BGM" title="Putar / Jeda Musik">▶</button>
                <button type="button" class="music-next-btn" id="music-next-btn" aria-label="Lagu Selanjutnya" title="Ganti Lagu Selanjutnya">⏭</button>
            </div>
            <div class="music-meta" id="music-meta-info" title="Klik untuk putar/jeda">
                <span class="music-title" id="music-title-text">${escapeHtml(track.title)}</span>
                <span class="music-sub">
                    <span id="music-artist-text">${escapeHtml(track.artist)}</span>
                    <div class="music-bars"><span></span><span></span><span></span></div>
                </span>
            </div>
            <button type="button" class="music-minimize-btn" id="music-minimize-btn" title="Kecilkan pemutar musik" aria-label="Kecilkan">✕</button>
        `;

        document.body.appendChild(player);

        const playBtn = player.querySelector('#music-toggle-btn');
        const nextBtn = player.querySelector('#music-next-btn');
        const metaInfo = player.querySelector('#music-meta-info');
        const minBtn = player.querySelector('#music-minimize-btn');

        playBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleMusic();
        });

        nextBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            nextTrack(true);
        });

        metaInfo.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleMusic();
        });

        minBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            player.classList.add('is-mini');
            localStorage.setItem('lxvoid_lofi_minimized', '1');
        });

        player.addEventListener('click', () => {
            if (player.classList.contains('is-mini')) {
                player.classList.remove('is-mini');
                localStorage.setItem('lxvoid_lofi_minimized', '0');
            }
        });
    }

    function setAudioStartTime(audioEl, startTime) {
        if (!startTime || startTime <= 0) return;
        if (audioEl.readyState >= 1) {
            try { audioEl.currentTime = startTime; } catch (e) {}
        } else {
            const onMeta = () => {
                try { audioEl.currentTime = startTime; } catch (e) {}
                audioEl.removeEventListener('loadedmetadata', onMeta);
            };
            audioEl.addEventListener('loadedmetadata', onMeta, { once: true });
        }
    }

    async function loadTrack(index, startTime = 0) {
        currentTrackIndex = (index + activePlaylist.length) % activePlaylist.length;
        sessionStorage.setItem('lxvoid_lofi_track_idx', currentTrackIndex.toString());

        const track = activePlaylist[currentTrackIndex];
        if (!track) return;

        sessionStorage.setItem('lxvoid_lofi_track_id', track.id || '');
        sessionStorage.setItem('lxvoid_lofi_track_type', track.type || 'direct');
        sessionStorage.setItem('lxvoid_lofi_track_title', track.title || '');
        sessionStorage.setItem('lxvoid_lofi_track_src', track.src || '');
        sessionStorage.setItem('lxvoid_lofi_track_ytid', track.youtubeId || '');

        updatePlayerUI(isPlaying);

        if (track.type === 'youtube') {
            initYouTubeEngine();
            // Stop HTML5 audio
            if (audio) {
                audio.pause();
                audio.src = '';
            }

            if (ytPlayer && ytReady && ytPlayer.loadVideoById) {
                try {
                    ytPlayer.unMute();
                    ytPlayer.setVolume(80);
                    ytPlayer.loadVideoById({
                        videoId: track.youtubeId,
                        startSeconds: startTime || 0
                    });
                    if (isPlaying) {
                        ytPlayer.playVideo();
                    } else {
                        ytPlayer.pauseVideo();
                    }
                } catch (e) {
                    console.warn('YT loadVideoById error:', e);
                }
            } else {
                // Queue pending action for when YouTube onReady fires
                pendingYTAction = {
                    videoId: track.youtubeId,
                    startSeconds: startTime || 0,
                    autoPlay: isPlaying || (sessionStorage.getItem('lxvoid_lofi_playing_intent') === '1')
                };
            }
        } else if (track.type === 'uploaded') {
            // Stop YouTube player
            if (ytPlayer && ytReady && ytPlayer.stopVideo) {
                try { ytPlayer.stopVideo(); } catch (e) {}
            }
            pendingYTAction = null;

            try {
                const blobUrl = await getUploadedBlobUrl(track);
                if (audio) {
                    audio.src = blobUrl;
                    setAudioStartTime(audio, startTime);
                }
            } catch (err) {
                console.warn('Gagal memuat uploaded track, lanjut track berikutnya:', err);
                nextTrack(isPlaying);
            }
        } else {
            // Direct audio stream / Default Lo-Fi
            if (ytPlayer && ytReady && ytPlayer.stopVideo) {
                try { ytPlayer.stopVideo(); } catch (e) {}
            }
            pendingYTAction = null;

            if (audio) {
                audio.src = track.src || track.url;
                setAudioStartTime(audio, startTime);
            }
        }

        updatePlayerUI(isPlaying);
    }

    function toggleMusic() {
        if (isPlaying) {
            pauseMusic();
        } else {
            playMusic();
        }
    }

    function playMusic() {
        attemptPlay();
    }

    async function attemptPlay() {
        const track = activePlaylist[currentTrackIndex];
        if (!track) return;

        sessionStorage.setItem('lxvoid_lofi_playing_intent', '1');

        if (track.type === 'youtube') {
            initYouTubeEngine();
            if (ytPlayer && ytReady && ytPlayer.playVideo) {
                try {
                    ytPlayer.unMute();
                    ytPlayer.setVolume(80);
                    ytPlayer.playVideo();
                    isPlaying = true;
                    sessionStorage.setItem('lxvoid_lofi_playing', '1');
                    sessionStorage.setItem('lxvoid_lofi_playing_intent', '1');
                    updatePlayerUI(true);
                    clearResumeHint();
                } catch (e) {
                    console.warn("YT play error:", e);
                    showResumeHint();
                }
            } else {
                isPlaying = true;
                sessionStorage.setItem('lxvoid_lofi_playing', '1');
                sessionStorage.setItem('lxvoid_lofi_playing_intent', '1');
                updatePlayerUI(true);
                if (pendingYTAction) {
                    pendingYTAction.autoPlay = true;
                } else {
                    pendingYTAction = {
                        videoId: track.youtubeId,
                        startSeconds: parseFloat(sessionStorage.getItem('lxvoid_lofi_time') || '0'),
                        autoPlay: true
                    };
                }
            }
        } else {
            if (!audio) return;
            if (!audio.src) {
                const savedTime = parseFloat(sessionStorage.getItem('lxvoid_lofi_time') || '0');
                await loadTrack(currentTrackIndex, savedTime);
            }
            const playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    isPlaying = true;
                    sessionStorage.setItem('lxvoid_lofi_playing', '1');
                    sessionStorage.setItem('lxvoid_lofi_playing_intent', '1');
                    updatePlayerUI(true);
                    clearResumeHint();
                }).catch((err) => {
                    console.warn('Audio play blocked by browser autoplay:', err);
                    isPlaying = false;
                    // Do NOT reset lxvoid_lofi_playing_intent so the user's next tap resumes immediately!
                    updatePlayerUI(false);
                    showResumeHint();
                });
            }
        }
    }

    function pauseMusic() {
        const track = activePlaylist[currentTrackIndex];
        if (track && track.type === 'youtube') {
            if (ytPlayer && ytReady && ytPlayer.pauseVideo) {
                try { ytPlayer.pauseVideo(); } catch (e) {}
            }
            if (pendingYTAction) pendingYTAction.autoPlay = false;
        } else {
            if (audio) {
                audio.pause();
                sessionStorage.setItem('lxvoid_lofi_time', audio.currentTime.toString());
            }
        }

        isPlaying = false;
        sessionStorage.setItem('lxvoid_lofi_playing', '0');
        sessionStorage.setItem('lxvoid_lofi_playing_intent', '0');
        updatePlayerUI(false);
        clearResumeHint();
    }

    async function nextTrack(autoPlay = true) {
        currentTrackIndex = (currentTrackIndex + 1) % activePlaylist.length;
        sessionStorage.setItem('lxvoid_lofi_track_idx', currentTrackIndex.toString());
        sessionStorage.setItem('lxvoid_lofi_time', '0');

        await loadTrack(currentTrackIndex, 0);

        if (autoPlay || isPlaying) {
            playMusic();
        }
    }

    function updatePlayerUI(playing) {
        const player = document.getElementById('floating-music-player');
        const playBtn = document.getElementById('music-toggle-btn');
        const titleEl = document.getElementById('music-title-text');
        const artistEl = document.getElementById('music-artist-text');

        const track = activePlaylist[currentTrackIndex];
        if (!track) return;

        if (titleEl) titleEl.innerText = track.title;
        if (artistEl) artistEl.innerText = track.artist;

        if (player) {
            if (playing) {
                player.classList.add('playing');
            } else {
                player.classList.remove('playing');
            }
        }

        if (playBtn) {
            playBtn.innerText = playing ? '⏸' : '▶';
            playBtn.title = playing ? 'Jeda Musik' : 'Putar Musik';
        }
    }

    let resumeListenerAttached = false;
    function showResumeHint() {
        const player = document.getElementById('floating-music-player');
        if (player) player.classList.add('pulse-hint');

        if (!resumeListenerAttached) {
            resumeListenerAttached = true;
            const onFirstGesture = () => {
                resumeListenerAttached = false;
                clearResumeHint();
                if (sessionStorage.getItem('lxvoid_lofi_playing_intent') === '1') {
                    attemptPlay();
                }
                window.removeEventListener('click', onFirstGesture, true);
                window.removeEventListener('touchstart', onFirstGesture, true);
                window.removeEventListener('keydown', onFirstGesture, true);
            };

            window.addEventListener('click', onFirstGesture, true);
            window.addEventListener('touchstart', onFirstGesture, true);
            window.addEventListener('keydown', onFirstGesture, true);
        }
    }

    function clearResumeHint() {
        const player = document.getElementById('floating-music-player');
        if (player) player.classList.remove('pulse-hint');
    }

    function setupLinkPersistence() {
        document.addEventListener('click', (e) => {
            const anchor = e.target.closest('a');
            if (!anchor) return;
            const href = anchor.getAttribute('href');
            if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
            if (anchor.target === '_blank') return;

            try {
                const targetUrl = new URL(href, window.location.href);
                if (targetUrl.origin === window.location.origin) {
                    const track = activePlaylist[currentTrackIndex];
                    let curTime = 0;
                    if (track && track.type === 'youtube') {
                        if (ytPlayer && ytReady && ytPlayer.getCurrentTime) {
                            try { curTime = ytPlayer.getCurrentTime() || 0; } catch (e) {}
                        }
                    } else if (audio) {
                        curTime = audio.currentTime || 0;
                    }

                    if (track) {
                        sessionStorage.setItem('lxvoid_lofi_track_id', track.id || '');
                        sessionStorage.setItem('lxvoid_lofi_track_title', track.title || '');
                        sessionStorage.setItem('lxvoid_lofi_track_type', track.type || '');
                        sessionStorage.setItem('lxvoid_lofi_track_ytid', track.youtubeId || '');
                        sessionStorage.setItem('lxvoid_lofi_track_src', track.src || '');
                    }
                    sessionStorage.setItem('lxvoid_lofi_playing', isPlaying ? '1' : '0');
                    sessionStorage.setItem('lxvoid_lofi_playing_intent', isPlaying ? '1' : '0');
                    sessionStorage.setItem('lxvoid_lofi_time', curTime.toString());
                    sessionStorage.setItem('lxvoid_lofi_track_idx', currentTrackIndex.toString());
                    sessionStorage.setItem('lxvoid_lofi_nav_time', Date.now().toString());
                    sessionStorage.setItem('lxvoid_lofi_navigating', '1');
                }
            } catch (err) {}
        }, { capture: true });

        window.addEventListener('beforeunload', () => {
            const track = activePlaylist[currentTrackIndex];
            let curTime = 0;
            if (track && track.type === 'youtube') {
                if (ytPlayer && ytReady && ytPlayer.getCurrentTime) {
                    try { curTime = ytPlayer.getCurrentTime() || 0; } catch (e) {}
                }
            } else if (audio) {
                curTime = audio.currentTime || 0;
            }

            if (curTime > 0) {
                sessionStorage.setItem('lxvoid_lofi_time', curTime.toString());
            }
            if (track) {
                sessionStorage.setItem('lxvoid_lofi_track_id', track.id || '');
                sessionStorage.setItem('lxvoid_lofi_track_title', track.title || '');
                sessionStorage.setItem('lxvoid_lofi_track_type', track.type || '');
                sessionStorage.setItem('lxvoid_lofi_track_ytid', track.youtubeId || '');
                sessionStorage.setItem('lxvoid_lofi_track_src', track.src || '');
            }
            sessionStorage.setItem('lxvoid_lofi_track_idx', currentTrackIndex.toString());
            sessionStorage.setItem('lxvoid_lofi_nav_time', Date.now().toString());
        });
    }

    function setupLinkPrefetch() {
        const prefetched = new Set();
        function prefetch(url) {
            if (prefetched.has(url)) return;
            prefetched.add(url);
            const link = document.createElement('link');
            link.rel = 'prefetch';
            link.href = url;
            document.head.appendChild(link);
        }

        document.addEventListener('mouseover', (e) => {
            const a = e.target.closest('a');
            if (!a) return;
            const href = a.getAttribute('href');
            if (href && !href.startsWith('#') && !href.startsWith('http') && a.target !== '_blank') {
                prefetch(href);
            }
        }, { passive: true });
    }

    // ================= 3. MODERN REFERENCE HEADER SCROLL BEHAVIOR =================
    function initHeaderScroll() {
        const header = document.querySelector('.modern-reference-header') || document.querySelector('.cyber-reference-header');
        if (!header) return;

        const holder = document.querySelector('.site-header-holder');
        let isScrolled = false;

        const updateHeader = () => {
            const scrollY = window.scrollY || window.pageYOffset;
            const triggerPoint = holder ? Math.max(25, (holder.offsetTop || 0) + 10) : 25;

            if (scrollY > triggerPoint) {
                if (!isScrolled) {
                    isScrolled = true;
                    header.classList.add('header-scrolled');
                }
            } else {
                if (isScrolled) {
                    isScrolled = false;
                    header.classList.remove('header-scrolled');
                }
            }
        };

        window.addEventListener('scroll', updateHeader, { passive: true });
        updateHeader();
    }

    // ================= 4. LXVOID CUSTOM SVG EMOJI PACK =================
    // Mengganti seluruh emoji Unicode standar dengan ikon vektor SVG custom bergaya LXVOID
    const LX_SVG_ICONS = {
        '👑': '<path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z" fill="rgba(255,215,0,0.28)" stroke="#ffd700" stroke-width="1.9"/><path d="M4 20h16" stroke="#ffd700" stroke-width="2"/>',
        '⭐': '<path d="M12 2.8l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2L3 9.4l6.2-.9L12 2.8z" fill="rgba(255,215,0,0.32)" stroke="#ffd700" stroke-width="1.8"/>',
        '🛡': '<path d="M12 2.5L4.5 5.8v5.7c0 4.9 3.2 9.1 7.5 10.5 4.3-1.4 7.5-5.6 7.5-10.5V5.8L12 2.5z" fill="rgba(0,229,255,0.2)" stroke="#00e5ff" stroke-width="1.8"/><path d="M12 7v9M8.5 11.5h7" stroke="#00e5ff" stroke-width="1.6"/>',
        '⚔': '<path d="M5 19l6-6M19 5l-8 8M14 5h5v5M5 5l14 14M10 5H5v5M19 19l-4-4" stroke="#e2e8f0" stroke-width="1.8"/><path d="M6 18l-2 2M18 18l2 2" stroke="#00e5ff" stroke-width="2"/>',
        '📋': '<rect x="5" y="4" width="14" height="17" rx="2.5" fill="rgba(0,229,255,0.14)" stroke="#00e5ff" stroke-width="1.8"/><path d="M9 4V3h6v1M8.5 10h7M8.5 14h5" stroke="#00e5ff" stroke-width="1.7"/>',
        '🎁': '<rect x="3.5" y="9" width="17" height="11.5" rx="2" fill="rgba(244,114,182,0.2)" stroke="#f472b6" stroke-width="1.8"/><path d="M2.5 9h19M12 9v11.5M12 9c-1.5-3-5-3.2-5-1s3.5 1 5 1zm0 0c1.5-3 5-3.2 5-1s-3.5 1-5 1z" stroke="#ffd700" stroke-width="1.8"/>',
        '⚡': '<path d="M13.5 2L5 13h6l-1.5 9L19 11h-6l.5-9z" fill="rgba(255,215,0,0.32)" stroke="#ffd700" stroke-width="1.8"/>',
        '✨': '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z" fill="rgba(0,229,255,0.3)" stroke="#00e5ff" stroke-width="1.6"/><path d="M18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" fill="#ffd700"/>',
        '💾': '<path d="M4 4.5A1.5 1.5 0 015.5 3h10.8L20 6.7V19.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 19.5v-15z" fill="rgba(0,229,255,0.16)" stroke="#00e5ff" stroke-width="1.8"/><rect x="7" y="13" width="10" height="8" rx="1" fill="rgba(0,229,255,0.25)" stroke="#00e5ff" stroke-width="1.5"/><path d="M8 3v5h7V3" stroke="#ffd700" stroke-width="1.6"/>',
        '🌿': '<path d="M5 19c2-7 7-12 15-14-1 8-6 13-13 14.5" fill="rgba(52,211,153,0.26)" stroke="#34d399" stroke-width="1.8"/><path d="M4 20c4-4 8-8 13-11" stroke="#34d399" stroke-width="1.6"/>',
        '💡': '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.7.5 1 1.2 1 2.1h5c0-.9.3-1.6 1-2.1A6 6 0 0012 3z" fill="rgba(255,215,0,0.24)" stroke="#ffd700" stroke-width="1.8"/>',
        '💰': '<circle cx="12" cy="13.5" r="7.5" fill="rgba(255,215,0,0.22)" stroke="#ffd700" stroke-width="1.8"/><path d="M9 4h6l-1.5 2.5h-3L9 4zM12 9.5v8M14 11.2c0-.9-.9-1.5-2-1.5s-2 .6-2 1.5c0 2 4 1.3 4 3.3 0 .9-.9 1.5-2 1.5s-2-.6-2-1.5" stroke="#ffd700" stroke-width="1.6"/>',
        '🎵': '<path d="M9 18V6l11-2v12" stroke="#00e5ff" stroke-width="1.9" fill="none"/><circle cx="6.5" cy="18" r="2.5" fill="rgba(0,229,255,0.35)" stroke="#00e5ff" stroke-width="1.8"/><circle cx="17.5" cy="16" r="2.5" fill="rgba(167,139,250,0.35)" stroke="#a78bfa" stroke-width="1.8"/>',
        '🔥': '<path d="M12.5 2.5c.8 3.2-2.2 5.2-2.2 7.5 0 1.4 1.1 2.4 2.4 2.4 1.6 0 2.6-1.4 2.3-3.4 2.7 1.7 4 4.3 4 6.8a7 7 0 11-14 0c0-3.8 2.4-7.1 5.5-9.8.6 1.5 1.3 2.1 2 2.1 0-2 0-3.8 0-5.6z" fill="rgba(255,107,74,0.32)" stroke="#ff6b4a" stroke-width="1.8"/>',
        '👤': '<circle cx="12" cy="8" r="4" fill="rgba(0,229,255,0.24)" stroke="#00e5ff" stroke-width="1.8"/><path d="M4.5 20a7.5 7.5 0 0115 0" fill="rgba(0,229,255,0.16)" stroke="#00e5ff" stroke-width="1.8"/>',
        '🗺': '<path d="M3 6l6-2.5L15 6l6-2.5v14.5L15 20.5 9 18l-6 2.5V6z" fill="rgba(0,229,255,0.14)" stroke="#00e5ff" stroke-width="1.8"/><path d="M9 3.5V18M15 6v14.5" stroke="#ffd700" stroke-width="1.6"/>',
        '🏆': '<path d="M7 4h10v5a5 5 0 01-10 0V4z" fill="rgba(255,215,0,0.28)" stroke="#ffd700" stroke-width="1.8"/><path d="M7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3M12 14v5M8 20h8" stroke="#ffd700" stroke-width="1.8"/>',
        '📍': '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 1113 0c0 4.8-6.5 11-6.5 11z" fill="rgba(255,107,107,0.28)" stroke="#ff6b6b" stroke-width="1.8"/><circle cx="12" cy="10" r="2.2" fill="#ffd700"/>',
        '💬': '<path d="M4 5.5A2.5 2.5 0 016.5 3h11A2.5 2.5 0 0120 5.5v8a2.5 2.5 0 01-2.5 2.5H9l-4.5 4v-4H6.5A2.5 2.5 0 014 13.5v-8z" fill="rgba(0,229,255,0.18)" stroke="#00e5ff" stroke-width="1.8"/><path d="M8.5 8.5h7M8.5 11.8h4.5" stroke="#00e5ff" stroke-width="1.6"/>',
        '❄': '<path d="M12 2v20M4 7l16 10M20 7L4 17M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5" stroke="#7dd3fc" stroke-width="1.8"/>',
        '💎': '<path d="M6 4h12l3.5 5.5L12 20.5 2.5 9.5 6 4z" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="1.8"/><path d="M2.5 9.5h19M9 4l-1.5 5.5L12 20.5l4.5-11L15 4" stroke="#7dd3fc" stroke-width="1.4"/>',
        '🎯': '<circle cx="12" cy="12" r="9" fill="rgba(255,107,107,0.16)" stroke="#ff6b6b" stroke-width="1.8"/><circle cx="12" cy="12" r="5" stroke="#ffffff" stroke-width="1.6"/><circle cx="12" cy="12" r="2" fill="#ff6b6b"/>',
        '👁': '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" fill="rgba(0,229,255,0.16)" stroke="#00e5ff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.8" fill="#00e5ff"/>',
        '🔗': '<path d="M10 14a4 4 0 010-5.6l2.4-2.4a4 4 0 115.6 5.6l-1.2 1.2" stroke="#00e5ff" stroke-width="1.9" fill="none"/><path d="M14 10a4 4 0 010 5.6L11.6 18a4 4 0 11-5.6-5.6l1.2-1.2" stroke="#a78bfa" stroke-width="1.9" fill="none"/>',
        '⛔': '<circle cx="12" cy="12" r="9" fill="rgba(239,68,68,0.25)" stroke="#f87171" stroke-width="1.8"/><path d="M7.5 12h9" stroke="#ffffff" stroke-width="2.2"/>',
        '✏': '<path d="M15.5 4.5l4 4L8 20H4v-4L15.5 4.5z" fill="rgba(255,215,0,0.22)" stroke="#ffd700" stroke-width="1.8"/><path d="M13 7l4 4" stroke="#ffd700" stroke-width="1.6"/>',
        '🌙': '<path d="M19.5 14.5A7.5 7.5 0 019.5 4.5a7.5 7.5 0 1010 10z" fill="rgba(167,139,250,0.3)" stroke="#a78bfa" stroke-width="1.8"/>',
        '💧': '<path d="M12 2.8C12 2.8 5.5 10 5.5 14.5a6.5 6.5 0 0013 0C18.5 10 12 2.8 12 2.8z" fill="rgba(56,189,248,0.3)" stroke="#38bdf8" stroke-width="1.8"/>',
        '🪨': '<path d="M5 18l-1-6 4-6h7l5 5-1 7-6 2H5z" fill="rgba(245,158,11,0.26)" stroke="#f59e0b" stroke-width="1.8"/><path d="M9 6l2 5-3 7" stroke="#fbbf24" stroke-width="1.4"/>',
        '🍃': '<path d="M20 4C11 4 5 9 4 19c7 0 13-3 15-10.5.4-1.5.7-3 1-4.5z" fill="rgba(45,212,191,0.28)" stroke="#2dd4bf" stroke-width="1.8"/><path d="M4 19c3.5-3.5 7.5-6.5 12-8.5" stroke="#2dd4bf" stroke-width="1.6"/>',
        '🎟': '<path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 100 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 100-4V8z" fill="rgba(255,215,0,0.22)" stroke="#ffd700" stroke-width="1.8"/><path d="M10 6v12" stroke="#ffd700" stroke-dasharray="2.5 2.5" stroke-width="1.6"/>',
        '✂': '<circle cx="6.5" cy="7" r="2.5" stroke="#00e5ff" stroke-width="1.8" fill="none"/><circle cx="6.5" cy="17" r="2.5" stroke="#00e5ff" stroke-width="1.8" fill="none"/><path d="M8.5 8.5L20 17M8.5 15.5L20 7" stroke="#e2e8f0" stroke-width="1.8"/>',
        '📁': '<path d="M3 6.5A2 2 0 015 4.5h4.5l2 2H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2v-11z" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="1.8"/>',
        '📱': '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5" fill="rgba(0,229,255,0.16)" stroke="#00e5ff" stroke-width="1.8"/><path d="M10.5 18h3" stroke="#00e5ff" stroke-width="1.8"/>',
        '🛍': '<path d="M5 8h14l-1.2 12H6.2L5 8z" fill="rgba(0,229,255,0.2)" stroke="#00e5ff" stroke-width="1.8"/><path d="M8.5 8V6a3.5 3.5 0 017 0v2" stroke="#ffd700" stroke-width="1.8" fill="none"/>',
        '➕': '<path d="M12 5v14M5 12h14" stroke="#34d399" stroke-width="2.4"/>',
        '📅': '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="rgba(0,229,255,0.14)" stroke="#00e5ff" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="#00e5ff" stroke-width="1.8"/>',
        '🔢': '<rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="rgba(167,139,250,0.18)" stroke="#a78bfa" stroke-width="1.8"/><path d="M8 9h2v6M14 9h2v3h-2v3h2" stroke="#e2e8f0" stroke-width="1.6"/>',
        '📢': '<path d="M4 10v4h3.5l7.5 4.5V5.5L7.5 10H4z" fill="rgba(255,215,0,0.24)" stroke="#ffd700" stroke-width="1.8"/><path d="M18 9a4 4 0 010 6M7 14l1.5 5" stroke="#00e5ff" stroke-width="1.8"/>',
        '🔒': '<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="rgba(251,191,36,0.2)" stroke="#fbbf24" stroke-width="1.8"/><path d="M8 10.5V7.5a4 4 0 018 0v3" stroke="#fbbf24" stroke-width="1.8" fill="none"/>',
        '🔐': '<rect x="4" y="10.5" width="13" height="10" rx="2.5" fill="rgba(255,215,0,0.22)" stroke="#ffd700" stroke-width="1.8"/><path d="M7 10.5V7.5a3.5 3.5 0 017 0v3" stroke="#ffd700" stroke-width="1.8" fill="none"/><circle cx="18.5" cy="14" r="2" fill="rgba(0,229,255,0.3)" stroke="#00e5ff" stroke-width="1.6"/>',
        '🔍': '<circle cx="10.5" cy="10.5" r="6.5" fill="rgba(0,229,255,0.16)" stroke="#00e5ff" stroke-width="1.9"/><path d="M15.5 15.5L20.5 20.5" stroke="#00e5ff" stroke-width="2.2"/>',
        '🗑': '<path d="M4.5 6.5h15M9 6.5V4h6v2.5M6.5 6.5l1 13.5h9l1-13.5" fill="rgba(248,113,113,0.18)" stroke="#f87171" stroke-width="1.8"/><path d="M10 10.5v6M14 10.5v6" stroke="#f87171" stroke-width="1.6"/>',
        '✉': '<rect x="3" y="5.5" width="18" height="13" rx="2.2" fill="rgba(0,229,255,0.16)" stroke="#00e5ff" stroke-width="1.8"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5" stroke="#00e5ff" stroke-width="1.8" fill="none"/>',
        '🎭': '<path d="M4 5h8v6a4 4 0 01-8 0V5z" fill="rgba(167,139,250,0.24)" stroke="#a78bfa" stroke-width="1.7"/><path d="M12 9h8v6a4 4 0 01-8 0V9z" fill="rgba(244,114,182,0.24)" stroke="#f472b6" stroke-width="1.7"/>',
        '📦': '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" fill="rgba(245,158,11,0.2)" stroke="#f59e0b" stroke-width="1.8"/><path d="M4 7.5L12 12l8-4.5M12 12v9" stroke="#fbbf24" stroke-width="1.6"/>',
        '✍': '<path d="M15.5 4.5l4 4L9 19l-5 1.5L5.5 15 15.5 4.5z" fill="rgba(255,215,0,0.22)" stroke="#ffd700" stroke-width="1.8"/><path d="M4 21h16" stroke="#00e5ff" stroke-width="1.6"/>',
        '🏷': '<path d="M4 11.5V4h7.5l8.5 8.5-7.5 7.5L4 11.5z" fill="rgba(0,229,255,0.2)" stroke="#00e5ff" stroke-width="1.8"/><circle cx="8.5" cy="8.5" r="1.4" fill="#ffd700"/>',
        '❤': '<path d="M12 20.5s-7.5-4.8-9-9.5A5 5 0 0112 6.8 5 5 0 0121 11c-1.5 4.7-9 9.5-9 9.5z" fill="rgba(251,113,133,0.4)" stroke="#fb7185" stroke-width="1.8"/>',
        '✅': '<circle cx="12" cy="12" r="9" fill="rgba(52,211,153,0.24)" stroke="#34d399" stroke-width="1.8"/><path d="M8 12.2l2.8 2.8 5.4-5.6" stroke="#34d399" stroke-width="2.1" fill="none"/>',
        '🛒': '<path d="M3 4h2.5l2.2 10.5h10.8L21 7H6.5" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="1.8"/><circle cx="9.5" cy="19" r="1.6" fill="#34d399"/><circle cx="17.5" cy="19" r="1.6" fill="#34d399"/>',
        '📸': '<rect x="3" y="7" width="18" height="12.5" rx="2.5" fill="rgba(0,229,255,0.18)" stroke="#00e5ff" stroke-width="1.8"/><circle cx="12" cy="13.2" r="3.4" stroke="#ffd700" stroke-width="1.8" fill="none"/><path d="M8 7l1.5-2.5h5L16 7" stroke="#00e5ff" stroke-width="1.7"/>',
        '⚠': '<path d="M12 3.2L2.5 19.5h19L12 3.2z" fill="rgba(251,191,36,0.26)" stroke="#fbbf24" stroke-width="1.8"/><path d="M12 9.5v4.5M12 16.8v.6" stroke="#fbbf24" stroke-width="2"/>',
        '📝': '<rect x="4" y="3.5" width="14" height="17" rx="2.2" fill="rgba(0,229,255,0.14)" stroke="#00e5ff" stroke-width="1.8"/><path d="M7.5 8.5h7M7.5 12h7M7.5 15.5h4.5" stroke="#00e5ff" stroke-width="1.6"/>',
        '📌': '<path d="M15 4l5 5-2 2-2.5-.5-3.5 3.5.5 2.5-2 2-3.5-3.5-3.5 3.5-1-1 3.5-3.5L2.5 10.5l2-2 2.5.5 3.5-3.5L10 3l5 1z" fill="rgba(255,107,107,0.26)" stroke="#ff6b6b" stroke-width="1.6"/>',
        '🔮': '<circle cx="12" cy="11" r="7" fill="rgba(167,139,250,0.32)" stroke="#a78bfa" stroke-width="1.8"/><path d="M7 20h10M9 17.5h6" stroke="#ffd700" stroke-width="1.8"/>',
        '⚙': '<circle cx="12" cy="12" r="3.2" fill="rgba(0,229,255,0.24)" stroke="#00e5ff" stroke-width="1.8"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" stroke="#94a3b8" stroke-width="2"/>',
        '📷': '<rect x="3" y="7" width="18" height="12.5" rx="2.5" fill="rgba(0,229,255,0.16)" stroke="#00e5ff" stroke-width="1.8"/><circle cx="12" cy="13.2" r="3.2" stroke="#00e5ff" stroke-width="1.7" fill="none"/><path d="M8.5 7l1.2-2.2h4.6L15.5 7" stroke="#00e5ff" stroke-width="1.6"/>',
        '🚪': '<rect x="5" y="3" width="14" height="18" rx="1.5" fill="rgba(248,113,113,0.18)" stroke="#f87171" stroke-width="1.8"/><circle cx="15.5" cy="12" r="1.2" fill="#ffd700"/>',
        '➖': '<path d="M5 12h14" stroke="#f87171" stroke-width="2.4"/>',
        '🔄': '<path d="M19.5 10A7.5 7.5 0 006 6.8L4 9M4.5 14A7.5 7.5 0 0018 17.2l2-2.2" stroke="#00e5ff" stroke-width="1.9" fill="none"/><path d="M4 5v4h4M20 19v-4h-4" stroke="#00e5ff" stroke-width="1.8" fill="none"/>',
        '↩': '<path d="M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-2" stroke="#00e5ff" stroke-width="1.9" fill="none"/>',
        '🙈': '<path d="M3 3l18 18M10.5 6.2A9.5 9.5 0 0121.5 12s-1.5 2.8-4.2 4.6M6.5 8.5C4.2 10 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.4 0 2.7-.3 3.8-.9" stroke="#fbbf24" stroke-width="1.8" fill="none"/>',
        '🏠': '<path d="M3.5 11.5L12 4l8.5 7.5V20h-6v-5.5h-5V20h-6v-8.5z" fill="rgba(0,229,255,0.18)" stroke="#00e5ff" stroke-width="1.8"/>',
        '🔴': '<circle cx="12" cy="12" r="6.5" fill="#ff4d4d" stroke="rgba(255,77,77,0.45)" stroke-width="3"/>',
        '🎮': '<path d="M6.5 8h11a4 4 0 013.8 5.2l-1 3.3a2.5 2.5 0 01-4.3.9L14 15h-4l-2 2.4a2.5 2.5 0 01-4.3-.9l-1-3.3A4 4 0 016.5 8z" fill="rgba(167,139,250,0.22)" stroke="#a78bfa" stroke-width="1.8"/><path d="M7.5 11.5h3M9 10v3" stroke="#00e5ff" stroke-width="1.6"/><circle cx="15.5" cy="11" r="1" fill="#ffd700"/><circle cx="17.5" cy="12.5" r="1" fill="#34d399"/>'
    };

    const LX_EMOJI_KEYS = Object.keys(LX_SVG_ICONS).sort((a, b) => b.length - a.length);
    const LX_EMOJI_REGEX = new RegExp(
        '(' + LX_EMOJI_KEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\uFE0F?',
        'gu'
    );
    const LX_SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'OPTION', 'TITLE', 'NOSCRIPT', 'CODE', 'PRE', 'SVG']);

    function createCustomEmojiEl(baseKey, rawEmoji) {
        const inner = LX_SVG_ICONS[baseKey];
        if (!inner) return null;
        const span = document.createElement('span');
        span.className = 'lx-emoji';
        span.setAttribute('aria-hidden', 'true');
        span.setAttribute('data-emoji', rawEmoji);
        span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" focusable="false">${inner}</svg>`;
        return span;
    }

    function replaceEmojisInTextNode(textNode) {
        const val = textNode.nodeValue;
        if (!val) return;
        LX_EMOJI_REGEX.lastIndex = 0;
        if (!LX_EMOJI_REGEX.test(val)) return;

        LX_EMOJI_REGEX.lastIndex = 0;
        const frag = document.createDocumentFragment();
        let lastIndex = 0;
        let match;

        while ((match = LX_EMOJI_REGEX.exec(val)) !== null) {
            if (match.index > lastIndex) {
                frag.appendChild(document.createTextNode(val.slice(lastIndex, match.index)));
            }
            const baseKey = match[1];
            const el = createCustomEmojiEl(baseKey, match[0]);
            if (el) frag.appendChild(el);
            else frag.appendChild(document.createTextNode(match[0]));
            lastIndex = LX_EMOJI_REGEX.lastIndex;
        }

        if (lastIndex < val.length) {
            frag.appendChild(document.createTextNode(val.slice(lastIndex)));
        }

        if (textNode.parentNode) {
            textNode.parentNode.replaceChild(frag, textNode);
        }
    }

    function replaceEmojisInTree(root) {
        if (!root) return;
        if (root.nodeType === Node.TEXT_NODE) {
            const p = root.parentElement;
            if (p && !LX_SKIP_TAGS.has(p.tagName) && !p.closest('.lx-emoji')) {
                replaceEmojisInTextNode(root);
            }
            return;
        }
        if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
        if (root.nodeType === Node.ELEMENT_NODE && (LX_SKIP_TAGS.has(root.tagName) || root.classList.contains('lx-emoji'))) {
            return;
        }

        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                const p = node.parentElement;
                if (!p) return NodeFilter.FILTER_REJECT;
                if (LX_SKIP_TAGS.has(p.tagName) || p.closest('.lx-emoji')) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        });

        const nodes = [];
        let n;
        while ((n = walker.nextNode())) {
            nodes.push(n);
        }
        for (const textNode of nodes) {
            replaceEmojisInTextNode(textNode);
        }
    }

    function initCustomEmojis() {
        replaceEmojisInTree(document.body);

        let isMutating = false;
        let scheduled = false;
        const pendingNodes = new Set();

        const flushPending = () => {
            scheduled = false;
            if (isMutating || pendingNodes.size === 0) return;
            isMutating = true;
            try {
                pendingNodes.forEach(node => {
                    if (node && node.isConnected) replaceEmojisInTree(node);
                });
                pendingNodes.clear();
            } finally {
                isMutating = false;
            }
        };

        const observer = new MutationObserver((mutations) => {
            if (isMutating) return;
            for (const m of mutations) {
                if (m.type === 'characterData' && m.target) {
                    pendingNodes.add(m.target);
                } else if (m.type === 'childList') {
                    for (const added of m.addedNodes) {
                        pendingNodes.add(added);
                    }
                }
            }
            if (!scheduled && pendingNodes.size > 0) {
                scheduled = true;
                requestAnimationFrame(flushPending);
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true
        });
    }

    // ================= INITIALIZATION =================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            initAnnouncement();
            initMusicPlayer();
            initHeaderScroll();
            initCustomEmojis();
        });
    } else {
        initAnnouncement();
        initMusicPlayer();
        initHeaderScroll();
        initCustomEmojis();
    }
})();
