# ChronoFlow — Clock, Timer & Pomodoro Extension

An aesthetic, offline-ready browser extension featuring a **Pomodoro Timer**, **World Clock**, **Countdown Timer**, and **Stopwatch**, paired with **10 built-in scenic wallpapers**, **live online / Unsplash wallpapers**, **6 animated gradients**, and **custom wallpaper upload**.

---

## Folder Structure

- `firefox/` — Ready-to-load build for **Mozilla Firefox** (MV3 with Firefox Sidebar & Event Page)
- `opera-chrome/` — Ready-to-load build for **Opera, Google Chrome, Edge, and Brave** (MV3 with Service Worker & Side Panel)

---

## Installation

### Mozilla Firefox
1. Open Firefox and go to:
   ```
   about:debugging#/runtime/this-firefox
   ```
   *(Or open `about:addons`, click the top-right **⚙️ Gear icon**, and choose **Debug Add-ons**.)*
2. Click **Load Temporary Add-on...**
3. Select the `manifest.json` file inside the **`firefox`** folder:
   ```
   ChronoFlow-Extension\firefox\manifest.json
   ```
4. Click the **ChronoFlow** icon on your toolbar (or open the Extensions 🧩 menu → **Pin to Toolbar**).

> **Note:** After editing files, click **Reload** next to ChronoFlow on `about:debugging#/runtime/this-firefox` to apply changes immediately.

---

### Opera (and Chrome / Edge / Brave)
1. Open your browser's Extensions page:
   - **Opera:** `opera://extensions`
   - **Chrome:** `chrome://extensions`
   - **Edge:** `edge://extensions`
2. Turn ON **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select the **`opera-chrome`** folder:
   ```
   ChronoFlow-Extension\opera-chrome
   ```
5. Pin **ChronoFlow** from the Extensions toolbar menu for quick access.

---

## Features & Shortcuts

- **10 Built-in Wallpapers:** Click the **🖼️ Next Wallpaper** icon in the top bar to cycle instantly, or open **⚙️ Settings** to pick from the thumbnail gallery.
- **Online Wallpapers (Unsplash):** Open **⚙️ Settings → Online Wallpapers**, pick a category, and click **Fetch Fresh Online Wallpaper**. Optionally paste a free Unsplash Access Key for keyword-matched Unsplash photos with photographer credits.
- **View Modes:** Use as a **Toolbar Popup**, **Sidebar / Side Panel**, or **Full Screen Tab**.
- **Keyboard Shortcuts:**
  - `Space` — Start / Pause active Pomodoro, Timer, or Stopwatch
  - `R` — Reset active tool
  - `L` — Record Lap (Stopwatch)
  - `Esc` — Close Settings or City Picker
