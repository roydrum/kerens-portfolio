## Video Loading & Gallery Experience Plan

### Goals

- **Consistent video loading behavior** across case studies and creative management.
- **Instant visual feedback** (posters + loaders) so pages never feel empty.
- **Reasonable performance** even with many videos (no network overload, smooth scrolling).

---

### 1. Centralize video loading logic

**Objective:** Have a single place to control how videos load, show posters, and indicate loading.

- **Create shared component**
  - File: `components/SmartVideo.tsx`
  - Responsibilities:
    - Accept `src`, optional `poster`, `caption`, `viewsLabel`, `onClick`, `aspectRatio` props.
    - Derive a default `poster` when not provided:
      - If `src` starts with `/videos/…/*.mp4`, look for `/videos/.../posters/<basename>.jpg`.
      - If `src` starts with `/creative-management/.../*.mp4`, look for `/creative-management/.../posters/<basename>.jpg`.
    - Use `IntersectionObserver` to:
      - Only set `video.src` (and switch `preload="none"` → `"metadata"`) when the element is near the viewport.
    - Manage `isLoading` state:
      - `true` until `readyState >= 1` or `loadedmetadata` fires.
      - Show loading overlay (spinner + label) while `isLoading` is `true`.
    - Playback behavior:
      - Autoplay muted once metadata is ready.
      - Unmute on hover (desktop), keep muted on mobile (to avoid autoplay audio).
    - Optional overlays:
      - View-count badge if `viewsLabel` is provided.
      - Caption text underneath if `caption` is provided.

- **Refactor existing usages**
  - Case studies (`app/case-studies/[slug]/page.tsx`):
    - Replace the inline `VideoPlayer` with `SmartVideo`.
    - Pass `viewsLabel` and `onClick` for the lightbox.
  - Creative management (`app/creative-management/[slug]/page.tsx`):
    - `VideoGrid` → use `SmartVideo` for each video.
    - `HiveGallery` → use `SmartVideo` for video cells (images remain as `<img>`).
  - Ensure all layouts (grid, hive, etc.) set the desired aspect ratio via props or wrapper styles.

---

### 2. Standardize poster thumbnails

**Objective:** Guarantee that every video has a fast-loading still image so pages never look empty, even if video decode is slow.

- **Directory conventions**
  - Case studies:
    - Videos: `public/videos/<case>/<file>.mp4`
    - Posters: `public/videos/<case>/posters/<file>.jpg`
  - Creative management:
    - Videos: `public/creative-management/<project>/<file>.mp4`
    - Posters: `public/creative-management/<project>/posters/<file>.jpg`

- **Poster generation**
  - For each `*.mp4`:
    - Extract a frame at ~1s:
      - `ffmpeg -ss 1 -i input.mp4 -frames:v 1 -q:v 3 poster.jpg`
    - Save as described above.
  - Optional: maintain a script (e.g. `scripts/optimise-media.sh`) that:
    - Walks `public/videos` and `public/creative-management`.
    - Re-encodes videos (see section 3).
    - Generates/refreshes posters so naming always matches the derived convention.

---

### 3. Optimize video encoding for web

**Objective:** Reduce “sound but no picture yet” behavior by making decoding faster and first frame cheap to render.

- **Encoding targets**
  - Resolution:
    - Vertical (most of your assets): max `1080x1920`, often `720x1280` is enough.
  - Codec & quality:
    - H.264 (`libx264`), `yuv420p`.
    - Bitrate:
      - 2–4 Mbps for 1080p.
      - 1–2 Mbps for 720p.
  - Keyframes:
    - GOP size ~1–2 seconds (30–60 frames at 30fps).
    - This reduces time to first keyframe, which reduces “audio only” periods.

- **ffmpeg baseline command (per file)**
  - Use as a pattern for a script:
    - Scale to reasonable resolution.
    - Set bitrate, buffer, and keyframe interval.

---

### 4. Loading strategy per context

**Objective:** Balance “instant feel” with performance depending on where and how videos appear.

- **Case studies detail pages**
  - Hero/primary videos (first 1–2 in the Assets grid):
    - Use standard lazy load but consider slightly more aggressive `rootMargin` (e.g. `300–400px`) so they start loading just before they scroll into view.
  - Remaining grid items:
    - Regular lazy load with `rootMargin ~ 200px`.

- **Creative management**
  - `Productions` grid:
    - Same behavior as case study grid for consistency.
  - `Hive` galleries:
    - Use `SmartVideo` for video cells with lazy loading.
    - Keep images as standard `<img loading="lazy">`.

- **Lightbox behavior**
  - When opening a video in the lightbox:
    - Use direct `src` (no lazy intersection).
    - Autoplay with controls.
    - Optionally, reuse the same poster for a smooth fade-in.

---

### 5. Performance and UX checks

**Objective:** Verify that changes actually improve perceived performance, especially for Wolt and Flo.

- **Manual checks**
  - Test on:
    - Desktop (Chrome/Edge/Safari).
    - Mobile simulator and a real device if possible.
  - Scenarios:
    - Navigate from homepage → each case study (Vimeo, Wolt, Flo, Bitpanda).
    - Navigate from homepage → each creative management project (BAU, Summer, Back to School, Productions).
    - Confirm:
      - No large “empty red” regions; galleries always show posters or placeholders.
      - Loader appears briefly on first load, then disappears reliably.
      - Hover unmute works and doesn’t cause layout jumps.

- **DevTools checks**
  - Network tab:
    - Ensure `*.mp4` and poster `*.jpg` requests are 200, not 404.
    - Compare sizes for Wolt/Flo vs Vimeo/others.
  - Performance / Lighthouse (optional):
    - Look for regressions in CLS (layout shift) and LCP (largest contentful paint) on detail pages.

---

### 6. Future improvements (optional)

- **CDN or streaming backend**
  - Consider moving heaviest videos to a video-optimized service (e.g. Mux, Cloudflare Stream, Vimeo) for:
    - Faster global delivery.
    - Adaptive bitrate streaming.
    - Better buffering behavior on slow networks.

- **Configurable thresholds**
  - Add props or a simple config for:
    - Root margin for intersection (how early to start loading).
    - Whether to auto-play or require click on mobile.
    - Different loader visuals (e.g. skeleton vs spinner) without changing every page.

